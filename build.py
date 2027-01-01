"""Build the portable version without npm, a CDN or a web server."""
from pathlib import Path
import base64
root=Path(__file__).parent
def read(n):return (root/n).read_text(encoding="utf-8")
html=read("src/shell.html")
for token,value in [
 ("/* STYLE */",read("src/style.css")),
 ("/* CODEC */",read("src/codec.js")),
 ("__DEMO__",base64.b64encode((root/"examples/Qanat.jef").read_bytes()).decode()),
 ("/* APP */",read("src/words.js")+'\n'+read("src/app.js"))]:
    assert html.count(token)==1
    html=html.replace(token,value)
html=html.replace('<html lang="ru">','<html lang="ru">\n<!--\n'+read("LICENSE")+'\n'+read("THIRD-PARTY-NOTICES.txt")+'\n-->')
(root/'index.html').write_text(html,encoding="utf-8")
