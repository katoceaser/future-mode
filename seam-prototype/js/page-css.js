// Styles for the captured GitHub repository page. Kept as a string so the same
// text can style the live page and the pixel snapshot the crossing bends.
window.FM = window.FM || {};
FM.pageCSS = String.raw`
.gh,.gh *{box-sizing:border-box}
.gh{
  --bg:#ffffff;--bg-subtle:#f6f8fa;--border:#d1d9e0;--border-muted:#d1d9e0b3;--fg:#1f2328;--muted:#59636e;
  --accent:#0969da;--green:#1f883d;--btn-bg:#f6f8fa;--topic-bg:#ddf4ff;--topic-fg:#0969da;--counter-bg:#818b981f;
  --header-bg:#000000;--header-fg:#ffffff;--header-line:#ffffff2e;--underline:#fd8c73;--folder:#54aeff;
  --k:#cf222e;--s:#0a3069;--f:#6639ba;--n:#0550ae;--row-hover:#f6f8fa;--label-border:#d1d9e0;
  color:var(--fg);background:var(--bg);min-height:100%;text-align:left;
  font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans",Helvetica,Arial,sans-serif;
}
.gh.dark{
  --bg:#0d1117;--bg-subtle:#151b23;--border:#3d444d;--border-muted:#3d444db3;--fg:#f0f6fc;--muted:#9198a1;
  --accent:#4493f8;--green:#238636;--btn-bg:#212830;--topic-bg:#388bfd1a;--topic-fg:#4493f8;--counter-bg:#656c7633;
  --header-bg:#010409;--header-line:#3d444db3;--folder:#9198a1;
  --k:#ff7b72;--s:#a5d6ff;--f:#d2a8ff;--n:#79c0ff;--row-hover:#151b23;--label-border:#3d444d;
}
.gh a{color:inherit;text-decoration:none;cursor:pointer}
.gh a.lnk{color:var(--accent)}
.gh a.lnk:hover,.gh .gh-name:hover{text-decoration:underline;color:var(--accent)}
.gh svg{display:inline-block;flex:none;vertical-align:text-bottom}
.gh button,.gh input{font:inherit;color:inherit;margin:0}
.gh h1,.gh h2,.gh h3,.gh p,.gh ul,.gh ol,.gh pre,.gh table{margin:0;padding:0}
.gh ul,.gh ol{list-style:none}
.gh .muted{color:var(--muted)}

.gh-top{display:flex;align-items:center;gap:6px;height:64px;padding:0 16px;background:var(--header-bg);color:var(--header-fg);border-bottom:1px solid var(--header-line)}
.gh-mark{display:grid;place-items:center;width:32px;height:32px;margin-right:10px}
.gh-topnav{display:flex;gap:2px;font-weight:600}
.gh-topnav span{display:flex;align-items:center;gap:5px;padding:8px 9px;white-space:nowrap}
.gh-topnav svg{opacity:.6}
.gh-top-right{margin-left:auto;display:flex;align-items:center;gap:10px}
.gh-searchbox{display:flex;align-items:center;gap:8px;width:200px;height:34px;padding:0 6px 0 10px;border:1px solid #ffffff4d;border-radius:6px;color:#ffffffb3;font-size:14px}
.gh-searchbox kbd{margin-left:auto;font:11px/1 inherit;border:1px solid #ffffff4d;border-radius:4px;padding:4px 6px}
.gh-signin{font-weight:600;padding:6px 8px}
.gh-signup{font-weight:600;padding:5px 10px;border-radius:6px;background:#fff;color:#000}
.gh.dark .gh-signup{background:#f0f6fc;color:#010409}
.gh-top-icon{display:grid;place-items:center;width:32px;height:32px;opacity:.85}

.gh-repohead{background:var(--bg-subtle);border-bottom:1px solid var(--border);padding:16px 16px 0}
.gh.dark .gh-repohead{background:#010409}
.gh-crumb{font-size:14px;padding:0 6px 12px}
.gh-crumb span.sl{color:var(--muted);margin:0 6px}
.gh-crumb strong{font-weight:600}
.gh-tabs{display:flex;gap:8px;overflow:hidden}
.gh-tab{display:flex;align-items:center;gap:8px;padding:0 8px;height:46px;white-space:nowrap;border-bottom:2px solid transparent;color:var(--fg)}
.gh-tab svg{color:var(--muted)}
.gh-tab.on{font-weight:600;border-bottom-color:var(--underline)}
.gh-counter{display:inline-block;min-width:20px;padding:0 6px;border-radius:2em;background:var(--counter-bg);font-size:12px;font-weight:500;line-height:18px;text-align:center}

.gh-main{max-width:1280px;margin:0 auto;padding:0 32px 48px}
.gh-title{display:flex;align-items:center;gap:8px;padding:16px 0;border-bottom:1px solid var(--border-muted);margin-bottom:24px;flex-wrap:wrap}
.gh-avatar{width:24px;height:24px;border-radius:4px;background:var(--counter-bg);display:grid;place-items:center;color:var(--muted)}
.gh-title h1{font-size:20px;font-weight:600;line-height:1.25}
.gh-label{border:1px solid var(--label-border);border-radius:2em;padding:0 7px;font-size:12px;font-weight:500;line-height:18px;color:var(--muted)}
.gh-title-actions{margin-left:auto;display:flex;gap:8px}
.gh-btn{display:inline-flex;align-items:center;gap:8px;height:32px;padding:0 12px;border:1px solid var(--border);border-radius:6px;background:var(--btn-bg);font-size:14px;font-weight:500;white-space:nowrap;cursor:pointer}
.gh-btn.sm{height:28px;padding:0 8px;font-size:12px}
.gh-btn svg{color:var(--muted)}
.gh-btn.green{background:var(--green);border-color:#1f232826;color:#fff}
.gh-btn.green svg{color:#fff}

.gh-layout{display:grid;grid-template-columns:minmax(0,1fr) 296px;gap:24px}
.gh-toolbar{display:flex;align-items:center;gap:8px;margin-bottom:16px}
.gh-toolbar .counts{display:flex;gap:16px;margin-left:8px;color:var(--muted);white-space:nowrap}
.gh-toolbar .counts strong{color:var(--fg);font-weight:600}
.gh-toolbar .grow{flex:1}
.gh-gotofile{display:flex;align-items:center;gap:8px;height:32px;width:min(210px,100%);padding:0 10px;border:1px solid var(--border);border-radius:6px;background:var(--bg);color:var(--muted)}
.gh-gotofile input{border:0;outline:0;background:transparent;width:100%;min-width:0;color:var(--fg)}
.gh-gotofile input::placeholder{color:var(--muted);opacity:1}
.gh-gotofile:focus-within{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}

.gh-files{border:1px solid var(--border);border-radius:6px;overflow:hidden;margin-bottom:16px}
.gh-commitbar{display:flex;align-items:center;gap:8px;min-height:53px;padding:8px 16px;background:var(--bg-subtle);border-bottom:1px solid var(--border);font-size:14px}
.gh-commitbar .who{font-weight:600;white-space:nowrap}
.gh-commitbar .msg{color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1}
.gh-commitbar .hash{color:var(--muted);font-size:12px;white-space:nowrap}
.gh-commitbar .commits{display:flex;align-items:center;gap:6px;font-weight:600;font-size:12px;white-space:nowrap}
.gh-bot{width:20px;height:20px;border-radius:50%;background:var(--counter-bg);flex:none}
.gh-row{display:grid;grid-template-columns:minmax(120px,34%) minmax(0,1fr) 110px;align-items:center;gap:16px;min-height:40px;padding:0 16px;border-top:1px solid var(--border-muted)}
.gh-row:first-of-type{border-top:0}
.gh-row:hover{background:var(--row-hover)}
.gh-row .nm{display:flex;align-items:center;gap:12px;min-width:0}
.gh-row .nm svg.dir{color:var(--folder)}
.gh-row .nm svg.fil{color:var(--muted)}
.gh-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gh-row .msg{color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gh-row .when{color:var(--muted);text-align:right;white-space:nowrap}

.gh-readme{border:1px solid var(--border);border-radius:6px}
.gh-readme-tabs{display:flex;gap:8px;padding:0 8px;border-bottom:1px solid var(--border);overflow:hidden}
.gh-readme-tabs span{display:flex;align-items:center;gap:8px;height:48px;padding:0 8px;white-space:nowrap;border-bottom:2px solid transparent}
.gh-readme-tabs span svg{color:var(--muted)}
.gh-readme-tabs span.on{font-weight:600;border-bottom-color:var(--underline)}
.gh-md{padding:32px;font-size:16px;line-height:1.5}
.gh-md h1{font-size:32px;font-weight:600;padding-bottom:.3em;border-bottom:1px solid var(--border-muted);margin-bottom:16px}
.gh-md h2{font-size:24px;font-weight:600;padding-bottom:.3em;border-bottom:1px solid var(--border-muted);margin:24px 0 16px}
.gh-md h3{font-size:20px;font-weight:600;margin:24px 0 16px}
.gh-md p{margin-bottom:16px}
.gh-md table{border-collapse:collapse;margin-bottom:16px;display:block;overflow:auto;max-width:100%}
.gh-md th,.gh-md td{border:1px solid var(--border);padding:6px 13px;text-align:left}
.gh-md th{font-weight:600}
.gh-md tr:nth-child(2n) td{background:var(--bg-subtle)}
.gh-md code{font:85%/1.45 ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,monospace;background:var(--counter-bg);border-radius:6px;padding:.2em .4em}
.gh-md pre{position:relative;background:var(--bg-subtle);border-radius:6px;padding:16px;margin-bottom:16px;overflow:auto;font:13.6px/1.45 ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,monospace;white-space:pre}
.gh-md pre code{background:transparent;padding:0;font:inherit}
.gh .tk{color:var(--k)}.gh .ts{color:var(--s)}.gh .tf{color:var(--f)}.gh .tn{color:var(--n)}

.gh-side h2{font-size:16px;font-weight:600;margin-bottom:16px}
.gh-side section{padding-bottom:24px}
.gh-side section + section{border-top:1px solid var(--border-muted);padding-top:24px}
.gh-about-text{font-size:16px;margin-bottom:16px}
.gh-about-link{display:flex;align-items:center;gap:8px;font-weight:600;margin-bottom:16px}
.gh-topics{display:flex;flex-wrap:wrap;gap:6px 4px;margin-bottom:16px}
.gh-topic{background:var(--topic-bg);color:var(--topic-fg);border-radius:2em;padding:0 10px;font-size:12px;font-weight:500;line-height:22px}
.gh-facts li{display:flex;align-items:center;gap:8px;color:var(--muted);margin-top:8px}
.gh-facts li strong{color:var(--fg);font-weight:600}
.gh-release{display:flex;align-items:center;gap:8px;font-weight:600}
.gh-release .latest{border:1px solid #1a7f37;color:#1a7f37;border-radius:2em;padding:0 7px;font-size:12px;font-weight:500;line-height:18px}
.gh.dark .gh-release .latest{border-color:#238636;color:#3fb950}
.gh-langbar{display:flex;height:8px;border-radius:6px;overflow:hidden;margin-bottom:10px}
.gh-langs{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:12px}
.gh-langs i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px}
.gh-langs b{font-weight:600}

@media(max-width:1011px){
  .gh-topnav{display:none}
  .gh-main{padding:0 16px 40px}
  .gh-toolbar .counts span.t{display:none}
}
@media(max-width:860px){
  .gh-layout{grid-template-columns:minmax(0,1fr)}
  .gh-searchbox{width:36px;padding:0 9px}.gh-searchbox span,.gh-searchbox kbd{display:none}
  .gh-row{grid-template-columns:minmax(0,1fr) 96px}.gh-row .msg{display:none}
  .gh-title-actions .gh-btn span.t{display:none}
  .gh-md{padding:20px}
}
@media(max-width:560px){
  .gh-toolbar .counts,.gh-commitbar .hash,.gh-commitbar .msg,.gh-signin{display:none}
  .gh-commitbar .who{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
  .gh-gotofile{flex:1;width:auto;min-width:0}
}
`;
