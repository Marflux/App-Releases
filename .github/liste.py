"""Schreibt nach einem Release <app>/update.json (danach schauen die Apps) und die Liste in der README.

python3 .github/liste.py                                  nur die Liste neu schreiben
python3 .github/liste.py <app> <version> <code> <apk>     neue Version eintragen
"""
import hashlib, json, pathlib, re, sys

REPO = "https://github.com/Marflux/App-Releases"
root = pathlib.Path(__file__).resolve().parent.parent


def conf(app):
    return dict(re.findall(r'^(\w+)="?([^"\n]*)"?$', (root / app / "app.conf").read_text(), re.M))


if len(sys.argv) > 1:
    app, version, code, apk = sys.argv[1:]
    apk = pathlib.Path(apk)
    data = apk.read_bytes()
    (root / app / "update.json").write_text(json.dumps({
        "tag_name": f"{app}-v{version}",
        "version_code": int(code),
        "body": (root / app / "neu" / "Neuerungen.md").read_text().strip(),
        "assets": [{
            "name": apk.name,
            "size": len(data),
            "digest": "sha256:" + hashlib.sha256(data).hexdigest(),
            "browser_download_url": f"{REPO}/releases/download/{app}-v{version}/{apk.name}",
        }],
    }, ensure_ascii=False, indent=2) + "\n")

rows = ["| App | Was sie macht | Version | Laden |", "|---|---|---|---|"]
for file in sorted(root.glob("*/app.conf"), key=lambda f: conf(f.parent.name)["NAME"].lower()):
    app, c = file.parent.name, conf(file.parent.name)
    news = root / app / "update.json"
    if not news.exists():
        rows.append(f"| **{c['NAME']}** | {c['TEXT']} | kommt noch | |")
        continue
    new = json.loads(news.read_text())
    asset, tag = new["assets"][0], new["tag_name"]
    rows.append(f"| **{c['NAME']}** | {c['TEXT']} | [{tag.split('-v')[-1]}]({REPO}/releases/tag/{tag}) "
                f"| [APK ({asset['size'] / 1e6:.0f} MB)]({asset['browser_download_url']}) |")

readme = root / "README.md"
readme.write_text(re.sub(r"(<!-- liste -->\n).*?(<!-- ende -->)", lambda m: m[1] + "\n".join(rows) + "\n" + m[2],
                         readme.read_text(), flags=re.S))
