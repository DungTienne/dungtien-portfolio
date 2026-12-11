---
title: DubFlow
hook: Paste a Douyin link and get back a video with subtitles and a Vietnamese voice-over.
summary: Translate and dub Douyin videos
color: '#C2401C'
category: desktop
version: v1.0.0
size: 120 MB
os: Windows 10/11
license: Free
price: Free
paid: false
featured: true
order: 2
tech: ['Python', 'FFmpeg', 'AI TTS']
links:
  - type: download
    url: '#'
    label: Download the Windows installer
  - type: github
    url: '#'
    label: Source code on GitHub
features:
  - title: Just paste a link
    desc: Paste a Douyin video link and the app downloads the video and extracts the speech.
  - title: Natural Vietnamese translation
    desc: The speech is translated and re-split into subtitles that match the timing of the picture.
  - title: AI voice-over
    desc: Pick a Vietnamese voice; the speech is fitted to the rhythm of the original video.
  - title: Finished video export
    desc: Subtitles and voice-over are merged into the video, exported as an MP4 ready to post.
specs:
  - label: Operating system
    value: Windows 10 / 11, 64-bit
  - label: Input
    value: A Douyin link or an .mp4 video file
  - label: Output
    value: .mp4 with subtitles and a Vietnamese voice-over
  - label: Size
    value: 120 MB installer (FFmpeg included)
  - label: Network
    value: Required, to download videos and call the translation and voice services
  - label: Languages
    value: Tiếng Việt, English
releases:
  - version: v1.0.0
    date: 2025-10-20
    notes: First release.
screenshots: []
---

DubFlow takes a Douyin link and returns a video with subtitles and a Vietnamese voice-over. The whole
pipeline of downloading, translating, dubbing and merging runs automatically on your machine.
