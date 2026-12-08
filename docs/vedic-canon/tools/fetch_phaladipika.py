#!/usr/bin/env python3
"""Fetch all 28 Sanskrit Phaladipika chapter page revisions from Wikisource.
Run explicitly from repository root with Python 3 and network access.
Stores source wikitext (not translated) and attribution; never edits app code.
"""
import hashlib, json, pathlib, re, sys, urllib.parse, urllib.request
API = "https://sa.wikisource.org/w/api.php"
ROOT = "फलदीपिका"
OUT = pathlib.Path(__file__).resolve().parent.parent / "texts" / "Phaladipika_Wikisource"
def api(**params):
    url = API + "?" + urllib.parse.urlencode({"format":"json","formatversion":"2",**params})
    req = urllib.request.Request(url,headers={"User-Agent":"TheAbsoluteCanon/1.0 (source archive; contact via GitHub kevinparksinc-maker/the-Absolute2.0)"})
    with urllib.request.urlopen(req, timeout=45) as res:
        data = json.load(res)
    if "error" in data: raise RuntimeError(data["error"])
    return data
def page(title):
    p = api(action="query",prop="revisions",titles=title,rvprop="ids|timestamp|content",rvslots="main")["query"]["pages"][0]
    r = p["revisions"][0]
    return p["title"], r["revid"], r["timestamp"], r["slots"]["main"]["content"]
def main():
    title, rev, ts, index = page(ROOT)
    # Index uses internal links to chapters under the book's root.
    links = list(dict.fromkeys(re.findall(r"\[\[("+ROOT+r"/[^\]|#]+)",index)))
    if len(links) != 28:
        raise RuntimeError(f"Expected 28 distinct chapter links, got {len(links)}; inspect index before proceeding.")
    staged = []
    for i, link in enumerate(links,1):
        t, rid, date, raw = page(link)
        if len(raw.strip()) < 200:
            raise RuntimeError(f"Chapter {i} is unexpectedly short; verify manually")
        b = raw.encode("utf-8")
        staged.append((f"{i:02d}.wiki",b,{"chapter":i,"title":t,"revision":rid,"timestamp":date,"source_url":"https://sa.wikisource.org/w/index.php?oldid="+str(rid),"sha256":hashlib.sha256(b).hexdigest(),"bytes":len(b)}))
    OUT.mkdir(parents=True,exist_ok=True)
    (OUT/"index.wiki").write_text(index,encoding="utf-8")
    for filename,b,record in staged:
        (OUT/filename).write_bytes(b)
    meta={"work":"Phaladipika by Mantreshvara","language":"Sanskrit","source":"Sanskrit Wikisource contributors","index_revision":rev,"index_url":"https://sa.wikisource.org/w/index.php?oldid="+str(rev),"license":"CC BY-SA 4.0; retain page-specific attribution and observe any additional applicable source notices","license_url":"https://creativecommons.org/licenses/by-sa/4.0/","changes":"Raw wikitext saved without translation","coverage_status":"28 source pages acquired; verse completeness and textual accuracy require separate review","chapters":[dict(record,file=filename) for filename,b,record in staged]}
    (OUT/"manifest.json").write_text(json.dumps(meta,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(f"Saved {len(staged)} chapter pages to {OUT}; not a verified critical edition.")
if __name__ == "__main__":
    main()
