/// Returns true when the SMTC session belongs to Party Display itself and should be ignored.
pub fn is_self_session(title: &str) -> bool {
    title.is_empty() || title == "Party Display"
}

pub fn is_channel_artist(artist: &str) -> bool {
    let a = artist.to_lowercase();
    a.ends_with("vevo") || a.ends_with(" - topic") || a.ends_with("official")
}

pub fn strip_title_noise(title: &str) -> String {
    const NOISE: &[&str] = &[
        "official video",
        "official music video",
        "official audio",
        "official lyric video",
        "official visualizer",
        "official",
        "lyric video",
        "lyrics",
        "lyric",
        "audio",
        "music video",
        "video",
        "visualizer",
        "hd",
        "hq",
        "4k",
        "720p",
        "1080p",
        "explicit",
        "explicit version",
        "clean",
        "radio edit",
        "album version",
        "single version",
    ];
    let mut s = title.trim().to_string();
    loop {
        let before = s.clone();
        for (open, close) in [('(', ')'), ('[', ']')] {
            if s.ends_with(close) {
                if let Some(pos) = s.rfind(open) {
                    let inner = s[pos + 1..s.len() - 1].trim().to_lowercase();
                    let is_noise = NOISE.contains(&inner.as_str())
                        || inner.contains("remaster")
                        || inner.contains("re-master");
                    if is_noise {
                        s = s[..pos].trim_end().to_string();
                        break;
                    }
                }
            }
        }
        if s == before {
            break;
        }
    }
    s
}

pub fn normalize_browser_track(title: &str, artist: &str) -> (String, String) {
    let clean_artist = artist
        .strip_suffix(" - Topic")
        .or_else(|| artist.strip_suffix("VEVO"))
        .or_else(|| artist.strip_suffix("Official"))
        .unwrap_or(artist)
        .trim()
        .to_string();
    let channel = is_channel_artist(artist);
    let (raw_name, final_artist) = if let Some(dash) = title.find(" - ") {
        let left = title[..dash].trim();
        let right = title[dash + 3..].trim();
        if !left.is_empty()
            && !right.is_empty()
            && (channel || left.eq_ignore_ascii_case(&clean_artist))
        {
            (right.to_string(), left.to_string())
        } else {
            (title.to_string(), clean_artist)
        }
    } else {
        (title.to_string(), clean_artist)
    };
    (strip_title_noise(&raw_name), final_artist)
}

/// SMTC reports the position as of the player's last timeline update, not now.
/// Many players (browsers especially) only update it on play/pause/seek, so a
/// playing track's real position is the reported one plus the time elapsed since.
/// Clamped to the duration when known; returned unchanged when the update time is
/// missing or in the future.
pub fn current_position_ms(
    reported_ms: u64,
    duration_ms: u64,
    last_updated_unix_ms: i64,
    now_unix_ms: i64,
    playing: bool,
) -> u64 {
    if !playing || last_updated_unix_ms <= 0 || now_unix_ms < last_updated_unix_ms {
        return reported_ms;
    }
    let position = reported_ms.saturating_add((now_unix_ms - last_updated_unix_ms) as u64);
    if duration_ms > 0 {
        position.min(duration_ms)
    } else {
        position
    }
}

/// A readable name for the app behind an SMTC session, from its AppUserModelId
/// (e.g. "chrome", "MSEdge", "Spotify.exe", "SpotifyAB.SpotifyMusic_zpdnekdrzrea0!Spotify").
pub fn friendly_source_name(app_id: &str) -> String {
    const KNOWN: &[(&str, &str)] = &[
        ("msedge", "Microsoft Edge"),
        ("chrome", "Google Chrome"),
        ("firefox", "Firefox"),
        ("308046b0af4a39cb", "Firefox"), // Firefox's AUMID is a hash of its install path
        ("brave", "Brave"),
        ("opera", "Opera"),
        ("vivaldi", "Vivaldi"),
        ("spotify", "Spotify"),
        ("zunemusic", "Media Player"),
        ("vlc", "VLC"),
        ("foobar2000", "foobar2000"),
        ("musicbee", "MusicBee"),
        ("aimp", "AIMP"),
        ("itunes", "iTunes"),
        ("applemusic", "Apple Music"),
        ("tidal", "TIDAL"),
        ("deezer", "Deezer"),
    ];
    let lower = app_id.to_lowercase();
    if let Some((_, name)) = KNOWN.iter().find(|(key, _)| lower.contains(key)) {
        return (*name).to_string();
    }
    // Unknown: last path segment, drop a packaged-app "!Entry" suffix and ".exe".
    let base = app_id.rsplit(['\\', '/']).next().unwrap_or(app_id);
    let base = base.split('!').next().unwrap_or(base);
    let base = base
        .strip_suffix(".exe")
        .or_else(|| base.strip_suffix(".EXE"))
        .unwrap_or(base);
    base.to_string()
}

pub fn detect_mime(bytes: &[u8]) -> Option<&'static str> {
    if bytes.starts_with(b"\xff\xd8\xff") {
        Some("image/jpeg")
    } else if bytes.starts_with(b"\x89PNG") {
        Some("image/png")
    } else {
        None
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn position_extrapolates_while_playing() {
        assert_eq!(
            current_position_ms(10_000, 200_000, 1_000_000, 1_030_000, true),
            40_000
        );
    }

    #[test]
    fn position_unchanged_when_paused() {
        assert_eq!(
            current_position_ms(10_000, 200_000, 1_000_000, 1_030_000, false),
            10_000
        );
    }

    #[test]
    fn position_clamped_to_duration() {
        assert_eq!(
            current_position_ms(190_000, 200_000, 1_000_000, 1_030_000, true),
            200_000
        );
    }

    #[test]
    fn position_unclamped_when_duration_unknown() {
        assert_eq!(
            current_position_ms(10_000, 0, 1_000_000, 1_030_000, true),
            40_000
        );
    }

    #[test]
    fn position_unchanged_without_valid_update_time() {
        assert_eq!(
            current_position_ms(10_000, 200_000, 0, 1_030_000, true),
            10_000
        );
        assert_eq!(
            current_position_ms(10_000, 200_000, 2_000_000, 1_030_000, true),
            10_000
        );
    }

    #[test]
    fn friendly_source_name_known_apps() {
        assert_eq!(friendly_source_name("chrome"), "Google Chrome");
        assert_eq!(friendly_source_name("MSEdge"), "Microsoft Edge");
        assert_eq!(friendly_source_name("308046B0AF4A39CB"), "Firefox");
        assert_eq!(friendly_source_name("Spotify.exe"), "Spotify");
        assert_eq!(
            friendly_source_name("SpotifyAB.SpotifyMusic_zpdnekdrzrea0!Spotify"),
            "Spotify"
        );
        assert_eq!(
            friendly_source_name("Microsoft.ZuneMusic_8wekyb3d8bbwe!Microsoft.ZuneMusic"),
            "Media Player"
        );
    }

    #[test]
    fn friendly_source_name_unknown_apps() {
        assert_eq!(
            friendly_source_name("C:\\Program Files\\Foo\\FooPlayer.exe"),
            "FooPlayer"
        );
        assert_eq!(
            friendly_source_name("Vendor.CoolPlayer_abc123!App"),
            "Vendor.CoolPlayer_abc123"
        );
        assert_eq!(friendly_source_name(""), "");
    }

    #[test]
    fn is_self_session_empty_title() {
        assert!(is_self_session(""));
    }

    #[test]
    fn is_self_session_party_display_title() {
        assert!(is_self_session("Party Display"));
    }

    #[test]
    fn is_self_session_normal_title_not_skipped() {
        assert!(!is_self_session("Bohemian Rhapsody"));
    }

    #[test]
    fn normalize_youtube_music_topic_suffix_stripped() {
        let (title, artist) = normalize_browser_track("Some Song", "Artist - Topic");
        assert_eq!(title, "Some Song");
        assert_eq!(artist, "Artist");
    }

    #[test]
    fn normalize_splits_title_when_topic_channel() {
        let (title, artist) =
            normalize_browser_track("Real Artist - Song Name", "Real Artist - Topic");
        assert_eq!(title, "Song Name");
        assert_eq!(artist, "Real Artist");
    }

    #[test]
    fn normalize_vevo_suffix_stripped() {
        let (title, artist) = normalize_browser_track("Artist - Song", "ArtistVEVO");
        assert_eq!(title, "Song");
        assert_eq!(artist, "Artist");
    }

    #[test]
    fn normalize_clean_title_and_artist_unchanged() {
        let (title, artist) = normalize_browser_track("Clean Title", "Regular Artist");
        assert_eq!(title, "Clean Title");
        assert_eq!(artist, "Regular Artist");
    }

    #[test]
    fn normalize_empty_artist_returns_title_as_is() {
        let (title, artist) = normalize_browser_track("Just A Title", "");
        assert_eq!(title, "Just A Title");
        assert_eq!(artist, "");
    }

    #[test]
    fn normalize_no_dash_in_title_returns_full_title() {
        let (title, artist) = normalize_browser_track("NoDashTitle", "Artist - Topic");
        assert_eq!(title, "NoDashTitle");
        assert_eq!(artist, "Artist");
    }

    #[test]
    fn strip_noise_official_video() {
        assert_eq!(strip_title_noise("My Song (Official Video)"), "My Song");
    }

    #[test]
    fn strip_noise_lyrics_parenthetical() {
        assert_eq!(strip_title_noise("My Song (Lyrics)"), "My Song");
    }

    #[test]
    fn strip_noise_remastered_with_year() {
        assert_eq!(
            strip_title_noise("Classic Track (Remastered 2011)"),
            "Classic Track"
        );
    }

    #[test]
    fn strip_noise_official_audio() {
        assert_eq!(
            strip_title_noise("Song Title (Official Audio)"),
            "Song Title"
        );
    }

    #[test]
    fn strip_noise_clean_title_unchanged() {
        assert_eq!(strip_title_noise("Normal Title"), "Normal Title");
    }

    #[test]
    fn strip_noise_bracket_noise_removed() {
        assert_eq!(strip_title_noise("Song [Official Video]"), "Song");
    }

    #[test]
    fn detect_mime_jpeg_magic_bytes() {
        let jpeg = b"\xff\xd8\xff\xe0some jpeg data";
        assert_eq!(detect_mime(jpeg), Some("image/jpeg"));
    }

    #[test]
    fn detect_mime_png_magic_bytes() {
        let png = b"\x89PNG\r\nsome png data";
        assert_eq!(detect_mime(png), Some("image/png"));
    }

    #[test]
    fn detect_mime_unknown_bytes_returns_none() {
        let unknown = b"\x00\x01\x02\x03";
        assert_eq!(detect_mime(unknown), None);
    }

    #[test]
    fn detect_mime_empty_slice_returns_none() {
        assert_eq!(detect_mime(&[]), None);
    }
}
