"""Sets neutral document properties on the media kit PDF. Needs pypdf.
Usage: python3 tools/clean-pdf.py assets/war-monitor-media-kit.pdf"""
import sys
from pypdf import PdfReader, PdfWriter

path = sys.argv[1]
reader = PdfReader(path)
writer = PdfWriter()
for page in reader.pages:
    writer.add_page(page)
writer.add_metadata({
    "/Title": "War Monitor media kit",
    "/Author": "War Monitor",
    "/Creator": "War Monitor",
    "/Producer": "War Monitor",
})
with open(path, "wb") as f:
    writer.write(f)
print("pages:", len(reader.pages))
