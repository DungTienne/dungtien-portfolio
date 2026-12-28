---
title: Veil
hook: Redact phone numbers, IDs, emails and bank accounts in Word and Excel files before you share them or use AI.
summary: Redact personal data in Word and Excel files
color: '#2F5D8A'
category: desktop
version: v0.3.0
size: 75 MB
os: Windows 10/11
license: Open source (MIT)
price: Free
paid: false
featured: true
order: 1
tech: ['C# / .NET 10', 'Avalonia', 'OpenXML', 'ExcelDataReader']
links:
  - type: download
    url: https://github.com/DungTienne/veil/releases/latest
    label: Download for Windows
  - type: github
    url: https://github.com/DungTienne/veil
    label: Source code on GitHub
features:
  - title: Detects 16 data types
    desc: Built for Vietnamese data, including phone numbers, emails, citizen IDs, tax codes, social insurance, bank accounts, licence plates and API keys.
  - title: Review before export
    desc: A phone number that appears 500 times is a single row. Every result shows why it was detected, its confidence and its context.
  - title: 6 redaction methods
    desc: Remove, full mask, partial mask, label, consistent pseudonyms, or fake data in the same format.
  - title: Restore after the AI edits
    desc: Send the clean copy to an AI, then bring the returned file back to Veil. The original values return and the AI's changes are kept.
specs:
  - label: Operating system
    value: Windows 10 / 11, 64-bit
  - label: Formats
    value: .docx, .xlsx, .xls
  - label: Size
    value: About 75 MB, a single .exe, nothing to install
  - label: Network
    value: Not required. Works fully offline
  - label: Licence
    value: Open source (MIT)
  - label: Language
    value: Vietnamese
  - label: Not supported yet
    value: PDF, PowerPoint, text in images; names and addresses need a custom rule
releases:
  - version: v0.3.0
    date: 2026-12-22
    notes: Restore redacted data after an AI edits the file.
  - version: v0.2.0
    date: 2026-12-17
    notes: Detects 12 more data types, 16 in total.
  - version: v0.1.0
    date: 2026-12-14
    notes: First release.
screenshots:
  - src: ./review.png
    alt: Veil's review screen listing phone numbers, emails, citizen IDs and bank accounts found in an Excel file
    caption: Review every result before you export
  - src: ./paste-text.png
    alt: Veil's paste text screen, with the original text on the left and the pseudonymised copy on the right
    caption: Clean a piece of text before pasting it into an AI tool
  - src: ./restore.png
    alt: Veil's restore screen putting the original values back into an AI answer
    caption: Restore the original data after an AI edits it
demo: doc-redactor
---

Veil scans the whole file, lets you review every result, then exports a new, clean copy that keeps your
Word or Excel formatting. The original file is never modified.

Everything runs on your machine and no content is sent anywhere. No automatic tool catches everything,
so check the clean copy before you send it.
