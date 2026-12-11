---
title: DocRedactor
hook: Mask ID numbers, phone numbers, emails and bank accounts across hundreds of Word, Excel and PDF files with a single click.
summary: Remove sensitive data from Word, Excel and PDF files
color: '#2F5D8A'
category: desktop
version: v1.0.2
size: 48 MB
os: Windows 10/11
license: Free for personal use · open source (MIT)
price: Free
paid: false
featured: true
order: 1
tech: ['C# / .NET 8', 'WPF', 'OpenXML', 'PdfPig', 'Regex']
links:
  - type: download
    url: '#'
    label: Download the Windows installer
  - type: github
    url: '#'
    label: Source code on GitHub
features:
  - title: Recognises Vietnamese-specific data
    desc: Citizen ID (CCCD/CMND), phone numbers, bank accounts, tax codes, licence plates, emails, addresses.
  - title: Batch processing
    desc: Drop in a whole folder; the app redacts file after file and reports how many items it masked.
  - title: Preview before redacting
    desc: Review each result, untick the ones you want to keep, or add your own keywords.
  - title: Real redaction, not just a black box
    desc: The content is removed from the file, so it cannot be selected and copied back out like with manual blacking-out.
specs:
  - label: Operating system
    value: Windows 10 / 11, 64-bit
  - label: Formats
    value: .docx, .xlsx, .pdf (with a text layer)
  - label: Size
    value: 48 MB installer · needs 200 MB free
  - label: Network
    value: Not required. Works fully offline
  - label: Licence
    value: Free for personal use · open source (MIT)
  - label: Languages
    value: Tiếng Việt, English
releases:
  - version: v1.0.2
    date: 2026-12-02
    notes: Detects business tax codes; fixed multi-column PDFs.
  - version: v1.0.1
    date: 2026-11-15
    notes: Large Excel files are processed 3 times faster.
  - version: v1.0.0
    date: 2026-11-01
    notes: First release.
screenshots: []
demo: doc-redactor
---

DocRedactor scans a document, finds sensitive information using Vietnamese patterns and masks it. The
original file stays untouched; the redacted copy is saved as a new file.

Everything runs on your machine. No document is ever uploaded to the Internet.
