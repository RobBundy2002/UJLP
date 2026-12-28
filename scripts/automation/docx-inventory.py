"""Read the saved pagination and text of a Word article without rendering it."""
import json
import sys
from xml.etree import ElementTree as ET
from zipfile import ZipFile

word = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'


def text(root):
    return ' '.join(node.text or '' for node in root.iter(word + 't'))


with ZipFile(sys.argv[1]) as doc:
    body = ET.fromstring(doc.read('word/document.xml'))
    properties = ET.fromstring(doc.read('docProps/app.xml'))
    headers = [text(ET.fromstring(doc.read(name))) for name in doc.namelist()
               if name.startswith('word/header') and name.endswith('.xml')]
    numbering = body.find('.//' + word + 'pgNumType')
    print(json.dumps({
        'pageCount': int(properties.findtext('{*}Pages')),
        'start': int(numbering.get(word + 'start', '1')) if numbering is not None else 1,
        'header': ' '.join(headers),
        'body': text(body),
    }))
