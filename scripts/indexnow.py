#!/usr/bin/env python3
"""Tell Bing and other IndexNow engines about changed pages.
Usage: python3 scripts/indexnow.py            (submits every URL in sitemap.xml)
       python3 scripts/indexnow.py /votes /   (submits only these paths)"""
import json, re, sys, urllib.request
HOST = "friscoisdbondfacts.com"
KEY = "2ae2a93b3319dbba9d52fb8dfba04ae8"
if len(sys.argv) > 1:
    urls = ["https://%s%s" % (HOST, p) for p in sys.argv[1:]]
else:
    urls = re.findall(r"<loc>([^<]+)</loc>", open("sitemap.xml").read())
body = json.dumps({"host": HOST, "key": KEY, "keyLocation": "https://%s/%s.txt" % (HOST, KEY), "urlList": urls}).encode()
req = urllib.request.Request("https://api.indexnow.org/indexnow", data=body, headers={"Content-Type": "application/json; charset=utf-8"})
with urllib.request.urlopen(req) as r:
    print(r.status, len(urls), "URLs submitted")
