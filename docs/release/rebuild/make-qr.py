from ctypes import CDLL, Structure, POINTER, c_int, c_ubyte
from PIL import Image, ImageDraw
from reportlab.graphics.barcode.qrencoder import QRCode, QR8bitByte, QRErrorCorrectLevel
from pathlib import Path
from ctypes.util import find_library
url=b'https://kuronekogataloco-pixel.github.io/Mizukiri/'
class QR(Structure):
    _fields_=[('version',c_int),('width',c_int),('data',POINTER(c_ubyte))]
lib=CDLL(find_library('qrencode'))
lib.QRcode_encodeData.argtypes=[c_int,POINTER(c_ubyte),c_int,c_int]
lib.QRcode_encodeData.restype=POINTER(QR)
lib.QRcode_free.argtypes=[POINTER(QR)]
payload=(c_ubyte*len(url)).from_buffer_copy(url)
ptr=lib.QRcode_encodeData(len(url),payload,0,2) # Q error correction, raw byte mode
assert ptr
q=ptr.contents
version=q.version; size=q.width
matrix=[[bool(q.data[i*size+j]&1) for j in range(size)] for i in range(size)]
lib.QRcode_free(ptr)
# Verify the exact code matrix against a separate QR implementation, allowing any valid mask.
independent=QRCode(version,QRErrorCorrectLevel.Q)
independent.addData(QR8bitByte(url))
matches=[]
for mask in range(8):
    independent.makeImpl(False,mask)
    if [[bool(v) for v in row] for row in independent.modules]==matrix: matches.append(mask)
assert matches, 'Independent matrix verification failed'
pixel=20
quiet=4
img=Image.new('RGB',((size+2*quiet)*pixel,)*2,'white')
d=ImageDraw.Draw(img)
for y in range(size):
    for x in range(size):
        if matrix[y][x]:
            a,b=(x+quiet)*pixel,(y+quiet)*pixel
            d.rectangle((a,b,a+pixel-1,b+pixel-1),fill='black')
dest=Path('/mnt/data/MIZUKIRI_QR.png')
img.save(dest,optimize=True)
with Image.open(dest) as check:
    assert check.size==img.size
    assert all((check.getpixel(((x+quiet)*pixel+pixel//2,(y+quiet)*pixel+pixel//2))==(0,0,0))==matrix[y][x] for y in range(size) for x in range(size))
print('Verified QR matrix:',url.decode(),'version',version,'mask',matches,'pixels',img.size)
