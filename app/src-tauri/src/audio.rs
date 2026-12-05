use base64::{engine::general_purpose::STANDARD, Engine as _};
use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use std::sync::atomic::{AtomicBool, Ordering};
use tauri::Emitter;

/// True while a loopback capture thread is running.
static CAPTURE_RUNNING: AtomicBool = AtomicBool::new(false);

/// Called from the frontend to start WASAPI loopback capture.
/// Spawns a thread and returns immediately. Safe to call multiple times.
/// Automatically restarts capture when the default audio output device changes
/// (e.g. when the user casts to a TV via Miracast).
#[tauri::command]
pub fn start_audio_capture(app: tauri::AppHandle) -> Result<(), String> {
    if CAPTURE_RUNNING
        .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
        .is_err()
    {
        return Ok(()); // Already running.
    }
    std::thread::spawn(move || {
        // Ok(()) means the default device changed — restart on the new default.
        // The pause lets the new device (e.g. a Miracast sink) settle before reopening
        // and bounds the restart rate if a stream keeps getting invalidated.
        let err = loop {
            if let Err(e) = run_loopback(app.clone()) {
                break e;
            }
            std::thread::sleep(std::time::Duration::from_secs(1));
        };
        eprintln!("Loopback error: {err}");
        let _ = app.emit("audio-capture-error", err.to_string());
        CAPTURE_RUNNING.store(false, Ordering::SeqCst);
    });
    Ok(())
}

/// Captures loopback audio from the current default output device.
/// Blocks while capturing. Returns Ok(()) when the default device changed and
/// capture should restart on the new default, or Err on a fatal error.
fn run_loopback(app: tauri::AppHandle) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
    let device = cpal::default_host()
        .default_output_device()
        .ok_or("No default output device")?;
    let device_name = device
        .description()
        .map(|d| d.to_string())
        .unwrap_or_default();

    let config = device.default_output_config()?;
    let channels = (config.channels() as usize).max(1);

    const CHUNK_SIZE: usize = 512;
    let mut buf = Vec::<f32>::new();

    // A stream opened on the *default* output device is watched by cpal (WASAPI
    // IMMNotificationClient): when the default changes, the error callback receives
    // StreamInvalidated (or DeviceNotAvailable if no output device is left).
    let (error_tx, error_rx) = std::sync::mpsc::channel::<cpal::Error>();

    let stream = device
        .build_input_stream::<f32, _, _>(
            config.config(),
            move |data: &[f32], _| {
                for frame in data.chunks(channels) {
                    buf.push(frame.iter().sum::<f32>() / frame.len() as f32);
                }
                while buf.len() >= CHUNK_SIZE {
                    let bytes: Vec<u8> = buf
                        .drain(..CHUNK_SIZE)
                        .flat_map(|f| f.to_le_bytes())
                        .collect();
                    let _ = app.emit("pcm-data", STANDARD.encode(&bytes));
                }
            },
            move |err| {
                let _ = error_tx.send(err);
            },
            None,
        )
        .map_err(|e| format!("Failed to open loopback stream: {e}"))?;

    stream.play()?;
    println!("✅ WASAPI loopback capture started on: {device_name}");

    for err in error_rx {
        match err.kind() {
            cpal::ErrorKind::StreamInvalidated | cpal::ErrorKind::DeviceNotAvailable => {
                println!("🔄 Default audio output changed ({err}). Restarting capture.");
                return Ok(());
            }
            _ => eprintln!("WASAPI stream error: {err}"),
        }
    }
    // The stream owns error_tx, so the channel only closes if cpal drops the callback.
    Err("Loopback stream closed unexpectedly".into())
}
