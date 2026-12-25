// Look: black enamel station signs with an orange line band, white lift-ticket paper, parking-ban flyers. Orange always means "go".
export default /* css */`
/* Without the web font: whatever bold face the device has, scaled to the same width so nothing overflows. */
@font-face{font-family:"Shred Narrow";src:local("Arial Narrow Bold"),local("ArialNarrow-Bold"),local("AvenirNextCondensed-Heavy"),local("AvenirNextCondensed-Bold"),local("Roboto Condensed Bold"),local("RobotoCondensed-Bold");size-adjust:80%}
@font-face{font-family:"Shred Wide";src:local("Arial Bold"),local("Arial-BoldMT"),local("HelveticaNeue-Bold"),local("Helvetica Neue Bold"),local("Roboto Bold"),local("Roboto-Bold"),local("Liberation Sans Bold"),local("DejaVu Sans Bold");size-adjust:64%}
.asu{--enamel:#15181b;--enamel2:#20252a;--rule:#39414a;--snow:#f3f6f8;--dim:#b3bdc6;--orange:#ed8b00;--orange2:#ffa51f;--ink:#17191c;--paper:#f6f3ea;--paperdim:#55524a;--red:#c8202f;--brass:#ffcf5c;
--dis:"Sofia Sans Extra Condensed","Shred Narrow","Shred Wide",sans-serif;--txt:Overpass,"Helvetica Neue",Helvetica,Arial,sans-serif;
--st:env(safe-area-inset-top,0px);--sb:env(safe-area-inset-bottom,0px);--sl:env(safe-area-inset-left,0px);--sr:env(safe-area-inset-right,0px);--pad:20px;
position:fixed;inset:0;z-index:10;overflow:hidden;pointer-events:none;color:var(--snow);font:400 16px/1.4 var(--txt);font-variant-numeric:tabular-nums lining-nums;-webkit-tap-highlight-color:transparent;-webkit-text-size-adjust:100%}
.asu *,.asu *::before,.asu *::after{box-sizing:border-box}
.asu [hidden]{display:none!important}
:where(.asu) :where(h1,h2,h3,p,dl,dd,ul){margin:0;padding:0;list-style:none}
:where(.asu) :where(button,input,textarea){font:inherit;color:inherit;margin:0}
:where(.asu) :where(button){border:0;background:none;padding:0;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none}
:where(.asu) :where(button:disabled){cursor:default}
:where(.asu) :where(h2){font:900 34px/.95 var(--dis);text-wrap:balance}
:where(.asu) :where(h3){font:900 23px/1 var(--dis)}
.asu :focus{outline:none}
.asu.by-key :focus{outline:3px solid #fff;outline-offset:2px;box-shadow:0 0 0 6px #000}
:where(.asu) .ico{width:22px;height:22px;display:block;flex:none}:where(.asu) .coin{width:1.05em;height:1.05em;flex:none;display:block}:where(.asu) .medal{width:26px;height:26px;display:block;flex:none}:where(.asu) .sign{width:18px;height:18px;flex:none;display:block}:where(.asu) .sign.wide{width:25px}
.price{display:inline-flex;align-items:center;gap:.25em;font:700 1.15em/1 var(--dis);white-space:nowrap}
.rar{display:inline-flex;align-items:center;gap:6px;font-weight:600;font-size:14px;line-height:1}
.newdot{position:absolute;top:7px;right:3px;width:9px;height:9px;border-radius:50%;background:var(--red);box-shadow:0 0 0 2px var(--orange)}

/* ------------------------------------------------ menu frame */
.menu{position:absolute;inset:0;display:grid;padding:calc(var(--pad) + var(--st)) calc(var(--pad) + var(--sr)) calc(var(--pad) + var(--sb)) calc(var(--pad) + var(--sl));grid-template-columns:var(--pw,440px) minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr) auto;column-gap:24px;pointer-events:none}
.menu>*{pointer-events:auto}
.menu[data-tab=locker],.menu[data-tab=packs],.menu[data-tab=music]{--pw:clamp(500px,46vw,660px)}
.menu[data-tab=settings]{--pw:clamp(480px,48vw,620px)}
.nav{grid-area:1/1;display:flex;background:var(--orange);color:var(--ink);border-radius:5px 5px 0 0;padding:6px 6px 0;overflow-x:auto;scrollbar-width:none}
.nav::-webkit-scrollbar{display:none}
.nav button{position:relative;flex:1 1 auto;min-width:44px;height:46px;padding:3px 10px 0;font:900 23px/1 var(--dis);border-radius:4px 4px 0 0;white-space:nowrap}
.nav button[aria-selected=true]{background:var(--enamel);color:var(--snow)}
.by-key .nav button:focus{outline-offset:-4px;box-shadow:none;outline-color:var(--ink)}
.by-key .nav button[aria-selected=true]:focus{outline-color:#fff}
.menu .pg{grid-area:2/1/5/2;background:var(--enamel);border-radius:0 0 5px 5px;padding:20px 22px 22px;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#59636d transparent;min-height:0}
.menu[data-tab=ride] .pg{grid-row:3/5}
.menu .mark{grid-area:2/1;width:auto;background:var(--enamel);padding:20px 22px 4px}
.menu:not([data-tab=ride]) .mark{display:none}
.stage{grid-area:2/2/4/3;pointer-events:none!important;position:relative;min-height:0}
.purse{grid-area:1/2;justify-self:end;align-self:start;display:flex;align-items:center;gap:7px;height:46px;padding:2px 16px 0 12px;background:var(--enamel);border-radius:5px;font:900 28px/1 var(--dis);pointer-events:none!important}
.menu .tk{grid-area:4/2;justify-self:end;align-self:end}
.pg .lede{color:var(--dim);font-size:15px;max-width:56ch;margin:5px 0 0}
.pg-top{display:flex;justify-content:space-between;align-items:center;gap:12px}

/* wordmark: the orange line runs downhill straight through SHRED, and the lower half slides with it */
.mark{display:block;margin:0;width:max-content;max-width:100%;font-weight:900;line-height:1;--m:1px}
.mk-row{display:block;font:900 calc(39*var(--m))/1 var(--dis);color:var(--snow)}
.mk-shred{position:relative;display:block;width:max-content;font:italic 900 calc(150*var(--m))/.74 var(--dis);height:calc(114*var(--m));letter-spacing:-.012em;color:var(--snow);padding-right:.06em}
.mk-shred .up,.mk-shred .dn{display:block;position:absolute;left:0;top:calc(5*var(--m));height:calc(114*var(--m));padding-right:.08em}
.mk-shred .up{position:relative;clip-path:polygon(-4% -20%,110% -20%,110% 68%,-4% 27%)}
.mk-shred .dn{clip-path:polygon(-4% 36%,110% 77%,110% 130%,-4% 130%);transform:translate(calc(9*var(--m)),calc(4*var(--m)))}
.mk-line{position:absolute;left:-1%;top:calc(39*var(--m));width:104%;height:calc(9*var(--m));background:var(--orange);transform-origin:0 0;transform:rotate(9.6deg)}
.mk-line::after{content:"";position:absolute;right:calc(-9*var(--m));top:50%;width:calc(21*var(--m));height:calc(21*var(--m));margin-top:calc(-10.5*var(--m));border-radius:50%;background:#fff;border:calc(5*var(--m)) solid var(--ink);box-shadow:0 0 0 calc(3*var(--m)) #fff}

/* ------------------------------------------------ line map */
.pg-ride{display:flex;flex-direction:column;justify-content:space-between;gap:14px}
.map{--rh:56px;--sx:26px;position:relative;margin-left:4px}
.map-line{position:absolute;left:14px;top:calc(var(--rh)/2);width:calc(var(--sx)*4);height:calc(var(--rh)*4);overflow:visible;pointer-events:none}
.ml{fill:none;stroke:var(--orange);stroke-width:11;vector-effect:non-scaling-stroke;stroke-linejoin:round}
.ml.dash{stroke-dasharray:9 6}
.stn{position:relative;display:flex!important;align-items:center;width:calc(100% - var(--i)*var(--sx));height:var(--rh);margin-left:calc(var(--i)*var(--sx));text-align:left}
.st-dot{position:relative;width:20px;height:20px;margin:0 14px 0 4px;border-radius:50%;background:#fff;border:4px solid var(--ink);flex:none}
.st-name{font:700 29px/1 var(--dis);padding:9px 12px 6px;border-radius:3px;white-space:nowrap}
.st-medal{margin-left:auto;padding-right:2px}
.stn:hover .st-name{background:var(--enamel2)}
.stn[aria-checked=true] .st-dot{box-shadow:0 0 0 4px #fff;background:var(--orange)}
.stn[aria-checked=true] .st-name{background:var(--snow);color:var(--ink);font-weight:900;font-size:33px}
.chs{display:flex;gap:2px;background:#0b0d0f;border-radius:4px;padding:3px}
.ch{flex:1;min-height:44px;padding:3px 8px 0!important;border-radius:3px;font:700 20px/1 var(--dis)!important;color:var(--dim)!important;white-space:nowrap}
.ch[aria-checked=true]{background:var(--snow)!important;color:var(--ink)!important}
.sky .ch::before{content:"";display:inline-block;width:15px;height:15px;border-radius:50%;margin:-3px 7px 0 0;vertical-align:middle;background:linear-gradient(#26335c 25%,#e8865a 80%)}
.sky .ch[data-v=bluebird]::before{background:linear-gradient(#2f86d6 45%,#f4fbff 55%)}
.sky .ch[data-v=night]::before{background:radial-gradient(circle at 35% 40%,#fff 0 12%,transparent 13%),radial-gradient(circle at 68% 65%,#fff 0 11%,transparent 12%),#1d2c4c;box-shadow:inset 0 0 0 1px #6b7c96}

/* ------------------------------------------------ lift ticket */
.tk{display:flex;width:min(100%,560px);color:var(--ink);filter:drop-shadow(0 8px 14px rgba(0,0,0,.45))}
.tk-main{flex:1;min-width:0;background:var(--paper) radial-gradient(circle at 50% 0,transparent 0) ;padding:16px 18px 13px;border-radius:5px 0 0 5px;-webkit-mask:radial-gradient(circle 8px at 100% 0,transparent 97%,#000) top/100% 51% no-repeat,radial-gradient(circle 8px at 100% 100%,transparent 97%,#000) bottom/100% 51% no-repeat;mask:radial-gradient(circle 8px at 100% 0,transparent 97%,#000) top/100% 51% no-repeat,radial-gradient(circle 8px at 100% 100%,transparent 97%,#000) bottom/100% 51% no-repeat}
.tk p{color:var(--paperdim);font-size:15px;line-height:1.34;margin-top:4px}
.tk-stub{position:relative;flex:none;width:146px;background:var(--orange)!important;color:var(--ink)!important;border-radius:0 5px 5px 0!important;display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:4px;font:700 20px/1 var(--dis)!important;padding:8px 10px!important;text-align:center;-webkit-mask:radial-gradient(circle 8px at 0 0,transparent 97%,#000) top/100% 51% no-repeat,radial-gradient(circle 8px at 0 100%,transparent 97%,#000) bottom/100% 51% no-repeat;mask:radial-gradient(circle 8px at 0 0,transparent 97%,#000) top/100% 51% no-repeat,radial-gradient(circle 8px at 0 100%,transparent 97%,#000) bottom/100% 51% no-repeat}
.tk-stub::before{content:"";position:absolute;left:0;top:14px;bottom:14px;border-left:3px dotted rgba(23,25,28,.5)}
.tk-stub b{font:900 33px/.9 var(--dis)}.tk-stub b.sm{font-size:28px}
.tk-stub:hover:not(:disabled){background:var(--orange2)!important}
.tk-stub:active:not(:disabled){transform:translateX(3px) rotate(.8deg)}
.tk-stub:disabled{background:#d8d3c4!important;color:#57534a!important}
.asu.by-key .tk-stub:focus{outline-offset:-7px;outline-color:var(--ink);box-shadow:none}
.tk.nostub .tk-stub{display:none!important}
.tk-ride .tk-stub{width:172px}.tk-ride .tk-stub b{font:italic 900 78px/.8 var(--dis)}
.aims{display:flex;flex-wrap:wrap;align-items:center;gap:4px 13px;margin-top:10px;font:700 21px/1 var(--dis)}
.aims span{display:inline-flex;align-items:center;gap:5px;padding-top:2px}.aims .medal{width:20px;height:20px;margin-top:-2px}
.aims .got{text-decoration:line-through;text-decoration-thickness:2px;opacity:.62}.aims .best{margin-left:auto}
.tk-tags{margin-bottom:7px}.tk .rar{font-size:14px;color:var(--ink)}
.odds{display:grid;grid-template-columns:repeat(4,auto);justify-content:space-between;gap:4px 10px;margin-top:11px;padding:9px 0 7px;border-top:2px solid var(--ink);border-bottom:2px solid var(--ink)}
.odds b{display:flex;align-items:center;gap:6px;font:900 27px/1 var(--dis)}.odds b .sign{margin-top:-3px}.odds span{display:block;font-size:13px;font-weight:600;line-height:1;margin-top:3px}
.tk .fine{font-size:13px;margin-top:7px}

/* ------------------------------------------------ locker */
.menu .pg-lock{padding:0;display:grid;grid-template-columns:118px minmax(0,1fr);overflow:hidden}
.rail{display:flex;flex-direction:column;background:#0c0e10;padding:12px 0;overflow:auto;border-radius:0 0 0 5px;scrollbar-width:none}
.rail button{position:relative;min-height:46px;padding:3px 14px 0;text-align:left;font:700 24px/1 var(--dis);color:var(--dim);white-space:nowrap;flex:none}
.rail button[aria-selected=true]{background:var(--enamel);color:#fff;font-weight:900}
.by-key .rail button:focus{outline-offset:-4px!important;box-shadow:none!important}
.rail .newdot{top:50%;margin-top:-5px;right:12px;background:var(--orange);box-shadow:none}
.lk-main{display:flex;flex-direction:column;min-height:0;min-width:0}
.lk-head{display:grid;grid-template-columns:auto 1fr;align-items:baseline;gap:8px 12px;padding:18px 18px 10px}
.lk-head span{color:var(--dim);font-size:15px;text-align:right}
.found{grid-column:1/-1;height:6px;background:#0b0d0f;border-radius:3px;overflow:hidden}.found i{display:block;height:100%;background:var(--snow);transform-origin:0 0}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;padding:6px 18px 20px;overflow:auto;align-content:start;grid-auto-rows:max-content;flex:1;min-height:0;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#59636d transparent}
.tile::before{content:"";display:block;padding-top:100%}
.tile{position:relative;border-radius:4px!important;background:radial-gradient(circle at 50% 38%,#4b5660,#29313a 75%)!important;overflow:hidden}
.tile .thumb{position:absolute;inset:6%;width:88%;height:88%;pointer-events:none}
.tile.no{background:#0e1114!important;box-shadow:inset 0 0 0 1px #2b3238}
.thumb.locked{filter:brightness(0) invert(.29)}
.tl-sign{position:absolute;left:5px;bottom:5px}
.tl-tag{position:absolute;top:4px;right:4px;font:900 17px/1 var(--dis);padding:3px 6px 1px;border-radius:3px;background:var(--orange);color:var(--ink)}
.tl-tag .ico{width:17px;height:17px}.tl-tag[data-k=on]{background:var(--snow);padding:2px 3px}.tl-tag[data-k=lock]{background:none;color:#7f8b96;padding:1px}
.tile.pick{box-shadow:inset 0 0 0 4px var(--snow)}.tile.no.pick{box-shadow:inset 0 0 0 4px var(--orange)}
.tile:hover:not(.pick){box-shadow:inset 0 0 0 2px var(--dim)}
.spots{position:relative;margin:0 18px 10px;height:72px;display:grid;grid-template-columns:repeat(4,1fr);align-items:center;justify-items:center;padding:0 16px;flex:none}
.deck{position:absolute;inset:0;width:100%;height:100%;border-radius:36px;opacity:.95}
.spot{position:relative;width:54px;height:54px;border-radius:50%!important;border:3px dashed #fff!important;background:rgba(12,14,16,.45)!important;display:grid!important;place-items:center}
.spot canvas{width:46px;height:46px}.spot[aria-checked=true]{border:4px solid var(--orange)!important;background:rgba(12,14,16,.8)!important;box-shadow:0 0 0 3px #fff}

/* ------------------------------------------------ packs */
.shelf{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px 14px;margin-top:16px}
.pk{display:flex!important;flex-direction:column;align-items:center;gap:0;min-width:0;padding:10px 6px 8px!important;border-radius:4px!important}
.pk .wrap{width:min(100%,clamp(96px,15.6vh,150px));height:auto;display:block;transition:transform .18s}
.pk b{font:900 22px/1 var(--dis);margin-top:10px;white-space:nowrap}
.cost{font:700 20px/1 var(--dis);color:var(--dim);margin-top:5px;min-height:23px}.cost .price{font-size:20px}
.pk.gift .cost{color:var(--orange2)}.pk.poor .wrap{filter:saturate(.45) brightness(.72)}
.pk:hover .wrap{transform:translateY(-3px) rotate(-1.5deg)}
.pk[aria-checked=true]{background:var(--snow)!important;color:var(--ink)!important}.pk[aria-checked=true] .cost{color:var(--ink)}
.hero{position:absolute;inset:0;display:grid;grid-template:100%/100%;place-items:center;perspective:900px;pointer-events:auto}
.hero-pk{position:relative;height:min(94%,470px);aspect-ratio:500/720;transition:transform .16s ease-out;filter:drop-shadow(0 26px 26px rgba(0,0,0,.55))}
.hero-pk .wrap{width:100%;height:100%;display:block}
.glint,.op-light{position:absolute;inset:7% 1.5%;overflow:hidden;pointer-events:none;mix-blend-mode:soft-light}
.glint::after{content:"";position:absolute;inset:-20% -60%;background:linear-gradient(105deg,transparent 42%,#fff 49%,transparent 57%);animation:glint 5.5s ease-in-out infinite}
@keyframes glint{0%,62%{transform:translateX(-60%)}100%{transform:translateX(60%)}}

/* opening */
.open{position:absolute;inset:0;pointer-events:auto;background:rgba(9,12,16,.95);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(10px,2.6vh,26px);padding:calc(16px + var(--st)) calc(16px + var(--sr)) calc(16px + var(--sb)) calc(16px + var(--sl))}
.op-pack{position:relative;height:min(62vh,520px);aspect-ratio:500/720;filter:drop-shadow(0 30px 34px rgba(0,0,0,.6))}
.op-pack .wrap{width:100%;height:100%;display:block}
.op-top,.op-bot{position:absolute;inset:0}
.op-top{clip-path:polygon(0 0,100% 0,100% 13%,88% 14.2%,74% 12.6%,58% 14.4%,41% 12.8%,27% 14.3%,12% 12.7%,0 14%)}
.op-bot{clip-path:polygon(0 14%,12% 12.7%,27% 14.3%,41% 12.8%,58% 14.4%,74% 12.6%,88% 14.2%,100% 13%,100% 100%,0 100%)}
.op-light{inset:12% 6% auto;height:14px;border-radius:50%;background:#fff;opacity:0;mix-blend-mode:normal;box-shadow:0 0 30px 14px #ffe7b0,0 -30px 90px 40px rgba(255,214,140,.75)}
.torn .op-top{transform:translate3d(46%,-60%,0) rotate(38deg);opacity:0;transition:transform .42s cubic-bezier(.2,.6,.4,1),opacity .42s ease-in}
.torn .op-light{opacity:1;transition:opacity .12s}
.torn .op-bot{transform:translate3d(0,9%,0);transition:transform .4s}
.op-tip{font:700 25px/1 var(--dis)}.torn .op-tip{visibility:hidden}
.open h2{font-size:38px;text-align:center}
.cards{display:flex;justify-content:center;gap:18px;--w:min(200px,calc((100vw - 32px - (var(--n) - 1)*18px)/var(--n)),calc((100vh - 270px)*.7))}
.cell{width:var(--w);flex:none}
.cd{display:block!important;width:100%;aspect-ratio:7/10;perspective:800px;border-radius:9px!important}
.cd-in{position:relative;width:100%;height:100%;transform-style:preserve-3d;transition:transform .42s cubic-bezier(.3,.1,.2,1.15)}.cd.fast .cd-in{transition-duration:.24s}
.cd.up .cd-in{transform:rotateY(180deg)}
.cd-back,.cd-face{position:absolute;inset:0;border-radius:9px;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden;border:4px solid var(--e)}
.cd[data-r=common]{--e:#7d8a95;--g:rgba(125,138,149,.25)}.cd[data-r=rare]{--e:#2f86ff;--g:rgba(47,134,255,.75)}.cd[data-r=epic]{--e:#ff4f6a;--g:rgba(255,79,106,.8)}.cd[data-r=legendary]{--e:#ffc42e;--g:rgba(255,196,46,.95)}
.cd-back{background:var(--enamel);display:grid;place-items:center;box-shadow:0 0 26px 3px var(--g)}
.cd[data-r=legendary]:not(.up) .cd-back{animation:pulse 1s ease-in-out infinite alternate}
@keyframes pulse{from{opacity:.86}to{opacity:1;transform:scale(1.025)}}
.cd-back{grid-template:100%/100%}.cd-back span{font:italic 900 calc(var(--w)*.86)/.72 var(--dis);color:var(--snow);padding-right:.06em}.cd-back i{position:absolute;left:-12%;top:47%;width:124%;height:4.5%;background:var(--orange);transform:rotate(16deg);border:solid var(--enamel);border-width:calc(var(--w)*.025) 0;box-sizing:content-box}
.cd:hover:not(.up) .cd-in{transform:rotateY(-14deg)}
.cd-face{transform:rotateY(180deg);background:var(--paper);color:var(--ink);display:flex;flex-direction:column;box-shadow:0 0 22px 1px var(--g)}
.cd-art{flex:1;min-height:0;overflow:hidden;display:grid;grid-template:100%/100%;place-items:center;background:radial-gradient(circle at 50% 40%,#5a6773,#262e36 78%)}
.cd-art .thumb{width:100%;height:100%;object-fit:contain;padding:5%}
.cd-text{padding:9px 9px 8px;text-align:left;display:flex;flex-direction:column;gap:4px;height:37%;flex:none}
.cd-text b{font:900 24px/.94 var(--dis);text-wrap:balance}.cd-text>span:last-child{font-size:13px;color:var(--paperdim);line-height:1}
.cd-act{height:44px;margin-top:10px;display:flex;justify-content:center;align-items:center}.cd-act .btn{width:100%;padding-inline:6px}
.dupe{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:14px;line-height:1;text-align:center;color:var(--snow)}.dupe .price{font-size:22px;color:var(--brass)}
.op-foot{display:flex;gap:12px;min-height:54px}
.moment{position:absolute;inset:0;z-index:3;background:#0a0b0d;display:grid;place-items:center;overflow:hidden;cursor:pointer;animation:flash .3s ease-out}
@keyframes flash{from{opacity:0}to{opacity:1}}
.rays{position:absolute;left:50%;top:44%;width:240vmax;height:240vmax;margin:-120vmax;background:repeating-conic-gradient(#ffc42e 0 7deg,#c67a08 7deg 9deg,#0a0b0d 9deg 18deg);animation:turn 24s linear infinite;-webkit-mask:radial-gradient(#000 4%,transparent 46%);mask:radial-gradient(#000 4%,transparent 46%)}
@keyframes turn{to{transform:rotate(360deg)}}
.mo-in{position:relative;text-align:center;display:flex;flex-direction:column;align-items:center;padding:0 20px;animation:slam .5s cubic-bezier(.2,1.5,.4,1)}
@keyframes slam{from{transform:scale(2.2)}to{transform:none}}
.mo-in .thumb{width:min(46vh,72vw,340px);height:auto;filter:drop-shadow(0 16px 30px rgba(0,0,0,.7))}.mo-in .sign{width:74px;height:54px}
.mo-in b{font:italic 900 clamp(50px,9vw,104px)/.84 var(--dis);text-shadow:0 3px 0 #000,0 0 40px #000}.mo-in span{margin-top:12px;font-size:17px;max-width:40ch;text-shadow:0 1px 8px #000,0 0 3px #000}

/* ------------------------------------------------ missions: flyers taped to the board */
.flyers{display:flex;flex-direction:column;gap:20px;margin-top:22px}
.flyer{position:relative;color:var(--ink);padding:20px 20px 14px;background:#ffd23f;box-shadow:0 5px 9px rgba(0,0,0,.4);transform:rotate(-.9deg)}
.flyer[data-i="1"]{background:#ff9fb4;transform:rotate(.8deg) translateX(5px)}.flyer[data-i="2"]{background:#a9dcf2;transform:rotate(-.4deg)}
.flyer::before{content:"";position:absolute;left:50%;top:-10px;width:86px;height:23px;margin-left:-43px;background:rgba(240,236,220,.62);transform:rotate(1.5deg)}
.flyer h3{font-size:31px;line-height:.95;text-wrap:balance}
.fl-bar{height:13px;margin-top:13px;border:2px solid var(--ink);overflow:hidden}.fl-bar i{display:block;height:100%;background:var(--ink);transform-origin:0 0}
.fl-foot{display:flex;justify-content:space-between;align-items:center;margin-top:9px;font-weight:600;font-size:15px}.fl-foot .price{font-size:26px;font-weight:900}

/* ------------------------------------------------ music */
.crates{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:20px 16px;margin-top:18px}
.rec{min-width:0}.rec-t{padding-top:9px;min-height:58px}.rec-t b{display:block;font:900 22px/.95 var(--dis);text-wrap:balance}.rec-t span{display:block;font-size:14px;color:var(--dim);line-height:1.25;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sleeve{position:relative;display:block!important;width:100%;aspect-ratio:1}
.sleeve .thumb{position:absolute;inset:0;width:100%;height:100%;transition:transform .2s;transform:scale(1.13)}.sleeve:hover .thumb{transform:scale(1.13) rotate(-1.5deg)}
.vinyl{position:absolute;z-index:1;left:72.5%;top:16.5%;width:30%;height:72.5%;overflow:hidden;display:none}
.vinyl::after{content:"";position:absolute;left:-146%;top:0;width:242%;height:100%;border-radius:50%;background:conic-gradient(transparent 0 6%,rgba(255,255,255,.42) 11%,transparent 17% 56%,rgba(255,255,255,.34) 61%,transparent 67%);animation:turn 1.8s linear infinite}
.rec.on .vinyl{display:block}.rec.on .rec-t b{color:var(--orange2)}
.rec.no .thumb{filter:grayscale(1) brightness(.34)}.rec.no .rec-t b{color:var(--dim)}
.sl-ico{position:absolute;z-index:2;left:8px;bottom:8px;width:36px;height:36px;border-radius:50%;background:var(--enamel);display:grid;place-items:center}.rec.on .sl-ico{background:var(--orange);color:var(--ink)}
.mix{display:flex!important;align-items:center;gap:8px;min-height:44px;font-size:14px!important;font-weight:600!important;white-space:nowrap}
.mix i{width:22px;height:22px;border:2px solid var(--dim);border-radius:3px;display:grid;place-items:center;flex:none}.mix i .ico{width:18px;height:18px}.mix[aria-checked=true] i{background:var(--snow);border-color:var(--snow);color:var(--ink)}
.sw{display:flex!important;align-items:center;gap:9px;min-height:44px;font:700 21px/1 var(--dis)!important}
.sw i{width:46px;height:26px;border-radius:13px;background:#4a545e;position:relative;transition:background .15s}.sw i::after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .15s}
.sw[aria-checked=true] i{background:var(--orange)}.sw[aria-checked=true] i::after{transform:translateX(20px)}
.np{display:flex;align-items:center;gap:16px}.np .buds{width:92px;flex:none}.np h2{font-size:31px}

/* ------------------------------------------------ settings */
.pg-set h2{margin:26px 0 9px}.pg-set h2:first-child{margin-top:0}
.sl{display:grid;grid-template-columns:76px 1fr 38px;align-items:center;gap:12px;min-height:46px;font:700 22px/1 var(--dis)}.sl output{text-align:right}
.sl input{appearance:none;-webkit-appearance:none;width:100%;height:44px;background:none;cursor:pointer;--v:50%}
.sl input::-webkit-slider-runnable-track{height:9px;border-radius:5px;background:linear-gradient(90deg,var(--orange) var(--v),#0a0c0e var(--v));box-shadow:0 0 0 1px #4a545e}
.sl input::-moz-range-track{height:9px;border-radius:5px;background:linear-gradient(90deg,var(--orange) var(--v),#0a0c0e var(--v));box-shadow:0 0 0 1px #4a545e}
.sl input::-webkit-slider-thumb{-webkit-appearance:none;width:26px;height:26px;margin-top:-8.5px;border-radius:50%;background:#fff;border:6px solid var(--ink);box-shadow:0 0 0 3px #fff}
.sl input::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:#fff;border:6px solid var(--ink);box-shadow:0 0 0 3px #fff}
.ctl{display:flex;flex-direction:column;gap:18px}.ctl h3{margin-bottom:5px}
.keys{display:grid;align-items:baseline;grid-template-columns:max-content 1fr;gap:0 18px;font-size:15px;line-height:1.3}.keys dt{font:700 20px/1.1 var(--dis);padding:6px 0 4px}.keys dd{padding:6px 0 4px;color:var(--dim)}
.code{display:grid;grid-template-columns:1fr auto;gap:10px;margin-top:12px;align-items:center}
.code textarea{width:100%;resize:none;border:0;border-radius:3px;background:var(--paper);color:var(--ink);padding:10px 12px;font:400 16px/1.300 var(--txt);word-break:break-all;touch-action:pan-y;user-select:text;-webkit-user-select:text}
.code textarea::placeholder{color:#6a665c}
.note{min-height:24px;margin-top:8px!important;font-weight:600;font-size:15px}

/* ------------------------------------------------ buttons */
.btn{min-height:44px;padding:4px 18px 0!important;border-radius:4px!important;background:var(--orange)!important;color:var(--ink)!important;font:900 23px/1 var(--dis)!important;display:inline-flex!important;align-items:center;justify-content:center;gap:8px;white-space:nowrap}
.btn:hover:not(:disabled){background:var(--orange2)!important}.btn:active:not(:disabled){transform:translateY(2px)}
.btn.dim{background:#3a444d!important;color:#fff!important}.btn.dim:hover:not(:disabled){background:#4a5661!important}
.btn.big{min-height:54px;font-size:28px!important;padding-inline:26px!important}.btn.huge{min-height:76px;font:italic 900 50px/1 var(--dis)!important}
.btn:disabled{background:#2b3238!important;color:#94a0aa!important}.btn.ok:disabled{background:var(--snow)!important;color:var(--ink)!important}

/* ------------------------------------------------ in-run display */
.hud,.touch{position:absolute;inset:0;opacity:0;visibility:hidden}
.asu[data-screen=hud] .hud{opacity:1;visibility:visible}.asu[data-screen=pause] .hud{opacity:.25;visibility:visible}
.hud{--hx:calc(22px + var(--sl));--hr:calc(22px + var(--sr));--hy:calc(16px + var(--st));-webkit-text-stroke:5px var(--enamel);paint-order:stroke fill;stroke-linejoin:round;text-shadow:0 2px 0 rgba(0,0,0,.35)}
.hud-pause,.hud-hint,.toast,.tb,.count{-webkit-text-stroke:0}
.hud-tl{position:absolute;left:var(--hx);top:var(--hy)}
.hud-score,.hud-speed b,.cb-pts,.cb-mult{-webkit-text-stroke-width:8px}
.hud-score{display:block;font:italic 900 68px/.8 var(--dis);transform-origin:0 50%;padding-top:6px}
.hud-sub{display:flex;align-items:center;gap:15px;margin-top:9px;font:700 25px/1 var(--dis)}
.hud-coins{display:flex;align-items:center;gap:5px;transform-origin:0 50%}.hud-coins .coin{filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))}
.hud-clean{color:#fff;transition:opacity .3s}.hud-clean.off{opacity:0}
.hud-tr{position:absolute;right:var(--hr);top:var(--hy);pointer-events:auto}
.hud-pause{width:50px;height:50px;border-radius:5px!important;background:rgba(21,24,27,.82)!important;display:grid!important;place-items:center}.hud-pause .ico{width:26px;height:26px}
.hud-line{position:absolute;left:50%;top:calc(var(--hy) + 12px);width:min(36vw,440px);transform:translateX(-50%)}
.hl-track{position:relative;height:8px;background:rgba(243,246,248,.92);border-radius:4px;box-shadow:0 0 0 2px var(--ink)}
.hl-done{position:absolute;inset:0;background:var(--orange);transform-origin:0 0;transform:scaleX(0);border-radius:4px}
.hl-ticks i{position:absolute;top:50%;width:12px;height:12px;margin:-6px;border-radius:50%;background:#fff;border:3px solid var(--ink)}
.hl-run{position:absolute;inset:0}.hl-dot{position:absolute;left:0;top:50%;width:26px;height:26px;margin:-13px;border-radius:50%;background:var(--orange);border:5px solid #fff;box-shadow:0 0 0 3px var(--ink)}
.hl-ends{display:flex;justify-content:space-between;margin-top:13px;font:700 19px/1 var(--dis)}
.hud-speed{position:absolute;right:var(--hr);bottom:calc(18px + var(--sb));display:flex;align-items:baseline;gap:7px;font:700 27px/1 var(--dis)}
.hud-speed b{font:italic 900 92px/.75 var(--dis);min-width:1.05em;text-align:right}
.hud-near{position:absolute;left:50%;top:56%;width:0;height:0}
.arc{position:absolute;left:-88px;top:-88px;width:176px;height:88px;overflow:hidden;transform-origin:50% 100%;transform:rotate(90deg);opacity:0;transition:opacity .12s}
.arc.tension{transform:scaleX(-1) rotate(90deg)}.arc.on{opacity:1}
.arc i{position:absolute;left:0;top:0;width:176px;height:176px;border-radius:50%;border:14px solid rgba(21,24,27,.82);clip-path:polygon(0 0,100% 0,100% 50%,0 50%)}
.arc .arc-ring{left:3px;top:3px;width:170px;height:170px;border:8px solid var(--snow)}.arc.full .arc-ring{border-color:var(--orange2)}.arc.tension.full .arc-ring{border-color:#ff5a4d}
.hud-air{position:absolute;left:104px;top:-20px;font:italic 900 42px/1 var(--dis);white-space:nowrap;opacity:0;transition:opacity .15s}.hud-air.on{opacity:1}
.hud-hint{position:absolute;left:50%;top:27%;transform:translateX(-50%);width:max-content;max-width:min(86vw,560px);padding:10px 18px 8px;border-radius:4px;background:rgba(21,24,27,.86);text-shadow:none;font-weight:600;font-size:17px;line-height:1.3;text-align:center;opacity:0;transition:opacity .25s}.hud-hint.on{opacity:1}
.hud-combo{position:absolute;left:50%;bottom:calc(20px + var(--sb));width:min(560px,calc(100vw - 420px));transform:translate(-50%,14px);opacity:0;transition:opacity .16s,transform .16s;text-align:center}.hud-combo.on{opacity:1;transform:translate(-50%,0)}
.cb-names{display:flex;flex-wrap:wrap;justify-content:center;gap:1px 0;font:700 27px/1.050 var(--dis)}
.cb-names span{display:inline-block;white-space:nowrap}.cb-names span+span::before{content:"+";margin:0 7px;color:var(--orange2);font:800 .8em/1 var(--txt)}.cb-names .more{color:#cfd8de}.cb-names .new{font-weight:900}
.cb-sum{display:flex;justify-content:center;align-items:baseline;gap:14px;margin-top:2px}.cb-pts{font:900 50px/.95 var(--dis)}.cb-mult{font:italic 900 58px/.9 var(--dis);color:var(--orange2)}
.cb-bar{height:10px;margin-top:5px;background:rgba(12,14,16,.72);border-radius:5px;overflow:hidden;box-shadow:0 0 0 2px rgba(12,14,16,.72)}.cb-fill{display:block;height:100%;background:var(--snow);transform-origin:50% 50%}.low .cb-fill{background:#ff5a4d}
.calls{position:absolute;inset:0;overflow:hidden;visibility:hidden}.asu[data-screen=hud] .calls{visibility:visible}
.call{position:absolute;left:0;right:0;top:26%;display:flex;flex-direction:column;align-items:center;text-align:center;padding:0 14px;-webkit-text-stroke:10px var(--enamel);paint-order:stroke fill;text-shadow:0 4px 0 rgba(0,0,0,.4)}
.call b{font:italic 900 clamp(54px,8vw,104px)/.84 var(--dis);text-wrap:balance}.call span{-webkit-text-stroke-width:7px;font:900 clamp(26px,3.2vw,38px)/1 var(--dis);margin-top:10px;color:var(--orange2)}
.call.near b,.call.info b{font-size:clamp(38px,4.6vw,58px)}.call.near b{color:#ffe08a}.call.near span,.call.info span{font-size:25px;color:#fff;margin-top:6px}
.call.bail b{background:var(--red);padding:.14em .24em .06em;text-shadow:none;-webkit-text-stroke:0;border-radius:4px;box-shadow:inset 0 0 0 5px var(--red),inset 0 0 0 8px #fff}.call.bail span{color:#fff}
.call.huge b{font-size:clamp(72px,12vw,160px);color:var(--orange2)}.call.huge span{color:#fff}
.count{position:absolute;left:50%;top:41%;width:220px;height:220px;margin:-110px;display:none;place-items:center}.count.on{display:grid}
.count-sign{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 8px 18px rgba(0,0,0,.5))}.count b{position:relative;font:900 134px/1 var(--dis);color:var(--ink);padding-top:14px}
.toast{position:absolute;left:var(--hx,22px);left:calc(22px + var(--sl));bottom:calc(22px + var(--sb));display:flex;align-items:center;gap:11px;max-width:300px;padding:9px 15px 7px 11px;border-radius:4px;background:rgba(21,24,27,.86);opacity:0;transform:translateX(-24px);transition:opacity .25s,transform .25s;visibility:hidden}
.toast.on{opacity:1;transform:none}.asu[data-screen=hud] .toast{visibility:visible}.toast .buds{width:46px;flex:none;align-self:center}.toast span{display:block;min-width:0}.toast span b{display:block;font:900 22px/1 var(--dis)}.toast span span{font-size:14px;color:var(--dim);line-height:1.2}

/* ------------------------------------------------ thumbs */
.touch{display:none;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.has-touch[data-screen=hud] .touch{display:block;opacity:1;visibility:visible}
.st-zone{position:absolute;left:0;bottom:0;width:46%;height:66%;pointer-events:auto;touch-action:none}
.st-base{position:absolute;left:0;top:0;width:128px;height:128px;margin:-64px;border-radius:50%;border:3px solid rgba(255,255,255,.75);background:rgba(12,14,16,.3);opacity:0}.st-base.on{opacity:1}
.st-knob{position:absolute;left:50%;top:50%;width:58px;height:58px;margin:-29px;border-radius:50%;background:#fff;border:5px solid var(--ink);box-shadow:0 0 0 3px #fff}
.st-tip{position:absolute;left:calc(30px + var(--sl));bottom:calc(52px + var(--sb));width:104px;height:104px;border-radius:50%;border:3px dashed rgba(255,255,255,.6);display:grid;place-items:center;font:900 24px/1 var(--dis);text-shadow:0 1px 4px #000;transition:opacity .3s}.used .st-tip{opacity:0}
.tb{position:absolute;border-radius:50%;display:grid;place-items:center;pointer-events:auto;touch-action:none;font:900 28px/1 var(--dis);text-align:center}
.tb b{padding-top:4px;pointer-events:none}
.tb-jump{right:calc(20px + var(--sr));bottom:calc(30px + var(--sb));width:116px;height:116px;background:rgba(237,139,0,.92);color:var(--ink);border:4px solid var(--ink);box-shadow:0 0 0 3px rgba(255,255,255,.85);font-size:36px}
.tb-grab{right:calc(132px + var(--sr));bottom:calc(14px + var(--sb));width:84px;height:84px;background:rgba(21,24,27,.82);color:#fff;box-shadow:0 0 0 3px rgba(255,255,255,.75)}
.tb.on{transform:scale(.93);filter:brightness(1.18)}
.has-touch .hud-speed{bottom:auto;top:calc(var(--hy) + 62px)}.has-touch .hud-speed b{font-size:56px}.has-touch .hud-speed{font-size:21px}
.has-touch .toast{bottom:auto;top:calc(118px + var(--st))}

/* ------------------------------------------------ pause, results, loading */
.pause{position:absolute;inset:0;pointer-events:auto;display:grid;place-items:center;padding:calc(14px + var(--st)) calc(14px + var(--sr)) calc(14px + var(--sb)) calc(14px + var(--sl));background:rgba(9,12,16,.55)}
.plate{width:min(760px,100%);max-height:100%;overflow:auto;background:var(--enamel);border-radius:5px}
.band{background:var(--orange);color:var(--ink);padding:14px 24px 9px;display:flex;justify-content:space-between;align-items:baseline;font:700 25px/1 var(--dis)}.band h2{font-size:42px}
.ps-in{display:grid;grid-template-columns:1fr 1.2fr;gap:26px;padding:24px}.ps-btns{display:flex;flex-direction:column;gap:10px}.ps-btns .btn{min-height:54px}.ps-btns .huge{min-height:84px;font-size:46px!important}
.ps-side .btn{margin:8px 0 12px}.ps-side .keys{border-top:2px solid var(--rule);padding-top:8px}
.results{position:absolute;inset:0;display:grid;pointer-events:none;padding:calc(var(--pad) + var(--st)) calc(var(--pad) + var(--sr)) calc(var(--pad) + var(--sb)) calc(var(--pad) + var(--sl));grid-template-columns:clamp(440px,44vw,600px) minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;column-gap:24px}
.results>*{pointer-events:auto}.results .stage{grid-area:1/2}
.slip{grid-area:1/1/3/2;align-self:start;max-height:100%;overflow:auto;background:var(--paper);color:var(--ink);border-radius:5px 5px 0 0;padding:22px 26px 30px;scrollbar-width:thin;overscroll-behavior:contain;-webkit-mask:linear-gradient(#000 0 0) top/100% calc(100% - 8px) no-repeat,conic-gradient(from -45deg at 50% 100%,#000 25%,transparent 0) bottom/16px 8px repeat-x;mask:linear-gradient(#000 0 0) top/100% calc(100% - 8px) no-repeat,conic-gradient(from 135deg at 50% 0,#000 90deg,transparent 0) bottom/16px 8px repeat-x}
.rs-head{position:relative;border-bottom:3px solid var(--ink);padding-bottom:12px}.rs-head h2{font-size:30px}
.rs-score{display:block;font:italic 900 118px/.8 var(--dis);margin:12px 0 0 -4px;letter-spacing:-.01em}
.rs-note{font-weight:600;font-size:16px;min-height:22px;margin-top:8px!important;display:flex;gap:12px;align-items:center}.rs-note em{font:900 21px/1 var(--dis);background:var(--ink);color:#fff;padding:5px 9px 2px}
.stamp{position:absolute;right:0;top:-2px;width:116px;height:116px;border:6px double color-mix(in srgb,var(--m) 78%,#200);border-radius:50%;display:grid;place-content:center;justify-items:center;color:color-mix(in srgb,var(--m) 62%,#200);opacity:0;transform:rotate(-14deg);background:color-mix(in srgb,var(--m) 16%,var(--paper))}
.stamp .medal{width:46px;height:46px}.stamp b{font:900 30px/.9 var(--dis);margin-top:3px}
.stamp.in{opacity:1;animation:thump .34s cubic-bezier(.3,.9,.4,1)}@keyframes thump{0%{opacity:0;transform:rotate(9deg) scale(2.6)}65%{opacity:1;transform:rotate(-16deg) scale(.93)}100%{transform:rotate(-14deg)}}
.lines .mi{background:#ffd23f;border-color:var(--paper);border-bottom-width:3px;margin:0 -8px;padding:5px 8px 3px}.lines .mi em{font:900 18px/1 var(--dis);margin-right:7px}
.rs-h{display:flex;justify-content:space-between;align-items:center}.rs-h b{display:flex;align-items:center;gap:5px;font:900 32px/1 var(--dis)}.rs-h .coin{width:24px;height:24px}
.rs-cols{display:grid;grid-template-columns:1.15fr 1fr;gap:26px;margin-top:16px}.lines{margin-top:6px!important;font-size:15px;line-height:1.25}
.lines li{display:flex;justify-content:space-between;gap:10px;padding:5px 0 3px;border-bottom:1px solid #cfcaba;align-items:baseline}.lines b{font:900 21px/1 var(--dis);white-space:nowrap}
.none{font-size:15px;color:var(--paperdim);margin-top:8px!important}
.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(84px,1fr));gap:10px 12px;margin-top:16px!important;padding-top:13px!important;border-top:3px solid var(--ink)}.facts dt{font-size:13px;color:var(--paperdim);line-height:1.2}.facts dd{font:900 25px/1 var(--dis);margin-top:3px!important}
.rs-act{grid-area:2/2;justify-self:end;display:flex;gap:10px;align-items:stretch}.rs-act .btn{min-height:76px;flex-direction:column;gap:3px}.rs-act .btn span{font:700 18px/1 var(--dis)}.rs-act .huge{padding-inline:46px!important;font-size:58px!important}
.loading{position:absolute;inset:0;background:#10151c linear-gradient(168deg,#1b2c46 0,#10151c 58%);display:grid;place-items:center;pointer-events:auto}.ld-in{width:min(540px,calc(100vw - 64px))}.ld-in .mark{--m:min(1.5px,.24vw)}.ld-in .hl-track{margin-top:52px}.ld-in p{margin-top:24px;font-weight:600}

/* ------------------------------------------------ short desktop */
@media (min-width:900px) and (max-height:700px){.menu .mark{padding-top:14px;--m:.8px}.map{--rh:50px}}
/* ------------------------------------------------ phone, portrait: stage on top, sheet below, tabs under the thumb */
@media (max-width:820px) and (orientation:portrait){
.asu{--pad:0px}
.menu{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto auto auto;padding:var(--st) 0 0;--sh:46vh}
.nav{grid-area:5/1;border-radius:0;padding:0 calc(4px + var(--sr)) var(--sb) calc(4px + var(--sl))}.nav button{height:54px;padding:3px 5px 0;border-radius:0;font-size:21px}
.menu .mark,.purse{grid-area:1/1}.menu .mark{--m:.63px;background:none;padding:14px 0 0 16px;justify-self:start;filter:drop-shadow(0 2px 8px rgba(0,0,0,.6));pointer-events:none}
.purse{margin:12px 12px 0 0;height:42px;font-size:25px}
.stage{grid-area:2/1}
.menu .pg,.menu[data-tab=ride] .pg{grid-area:3/1;border-radius:0;padding:14px 16px;max-height:var(--sh)}
.menu .tk{grid-area:4/1;width:100%;justify-self:stretch;filter:none;background:var(--enamel);padding:0 10px 10px}
.menu[data-tab=missions],.menu[data-tab=settings]{--sh:62vh}
.menu[data-tab=missions] .pg,.menu[data-tab=settings] .pg{grid-row:3/5}
.pg-ride{gap:8px}.menu[data-tab=ride] .pg{padding:8px 14px 10px;max-height:none}.map{--rh:44px;--sx:17px}.st-name{font-size:26px;padding:7px 10px 4px}.stn[aria-checked=true] .st-name{font-size:28px}
.tk-main{padding:12px 13px 9px}.tk p{font-size:14px}.tk-stub{width:112px}.tk-ride .tk-stub{width:122px}.tk-ride .tk-stub b{font-size:60px}.tk h2{font-size:29px}.aims{gap:4px 10px;font-size:19px;margin-top:8px}
.tk-gear .bio{display:none}
.menu .pg-lock{display:flex;flex-direction:column;padding:0}.rail{flex-direction:row;padding:0 8px;border-radius:0;flex:none}.rail button{padding:4px 12px 0;font-size:22px}.rail .newdot{top:9px;right:4px;margin:0}
.lk-head{padding:12px 16px 6px}.lk-head h2{font-size:27px}.grid{padding:4px 16px 14px;grid-template-columns:repeat(auto-fill,minmax(76px,1fr))}.spots{height:66px;margin:4px 16px 6px}
.menu .pg-packs{padding:12px 0 10px}.pg-packs h2,.pg-packs .lede{padding:0 16px}.shelf{display:flex;gap:4px;overflow-x:auto;margin-top:8px;padding:0 12px;scrollbar-width:none}.pk{flex:none;width:104px;padding:8px 4px 6px!important}.pk .wrap{width:76px}.pk b{font-size:19px;margin-top:7px}
.odds{gap:4px 6px;margin-top:8px;padding:7px 0 5px}.odds .sign{width:15px;height:15px}.odds .sign.wide{width:20px}.odds b{font-size:23px}
.hero-pk{height:min(90%,360px)}
.tk-pack .tk-main{padding-inline:12px}.tk-pack .tk-stub{width:94px}
.np .buds{width:62px}.np{gap:11px}.crates{grid-template-columns:repeat(2,minmax(0,1fr))}
.code{grid-template-columns:1fr}.code .btn{justify-self:start}
.cards{flex-wrap:wrap;gap:12px;--w:min(150px,calc((100vw - 56px)/2),calc((100vh - 230px - var(--sb))/2*.7 - 38px))}.cards[data-n="5"]{--w:min(112px,calc((100vw - 56px)/3))}
.cards[data-n="5"] .cd-text b{font-size:20px}.cards[data-n="5"] .cd-text{padding:7px 6px 5px;height:54%;gap:2px}.cards[data-n="5"] .btn{font-size:20px!important}.op-foot{gap:8px}.op-foot .btn.big{font-size:25px!important;padding-inline:16px!important}
.op-pack{height:min(56vh,440px)}
.hud{--hx:calc(14px + var(--sl));--hr:calc(12px + var(--sr))}.hud-score{font-size:56px}.hud-sub{gap:11px;font-size:23px}
.hud-line{top:calc(var(--hy) + 98px);width:calc(100vw - 72px)}.hl-ends{margin-top:12px;font-size:18px}
.hud-speed{bottom:calc(150px + var(--sb))}.has-touch .hud-speed{top:calc(var(--hy) + 56px)}
.has-touch .toast,.toast{top:calc(172px + var(--st));bottom:auto;left:14px}
.has-touch .hud-speed{right:calc(74px + var(--sr));top:calc(var(--hy) + 6px)}
.hud-combo{width:calc(100vw - 32px);bottom:calc(212px + var(--sb))}.cb-names{font-size:25px}.cb-pts{font-size:42px}.cb-mult{font-size:50px}
.hud-near{top:50%}.arc{transform:rotate(90deg) scale(.8)}.arc.tension{transform:scaleX(-1) rotate(90deg) scale(.8)}.hud-air{left:84px;font-size:36px}
.hud-hint{top:30%}.call{top:30%}
.ps-in{grid-template-columns:1fr;gap:16px;padding:18px}.ps-side .keys{display:none}
.results{padding:var(--st) 0 0;grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(150px,1fr) auto auto}
.results .stage{grid-area:1/1}.slip{grid-area:2/1;max-height:62vh;padding:18px 18px 22px;border-radius:0}.rs-act{grid-area:3/1;justify-self:stretch;background:var(--enamel);padding:10px 10px calc(10px + var(--sb));gap:8px}.rs-act .btn{min-height:66px;padding-inline:14px!important}.rs-act .huge{flex:1;font-size:46px!important}
.rs-score{font-size:92px}.stamp{width:100px;height:100px}.stamp .medal{width:38px;height:38px}.stamp b{font-size:26px}.rs-cols{gap:18px}.lines{font-size:14px}
}
/* ------------------------------------------------ phone, landscape */
@media (max-height:500px) and (orientation:landscape){
.asu{--pad:10px}.menu{--pw:352px;column-gap:14px}
.menu[data-tab=locker],.menu[data-tab=packs],.menu[data-tab=music],.menu[data-tab=missions],.menu[data-tab=settings]{--pw:clamp(400px,52vw,470px)}
.nav{padding:4px 4px 0}.nav button{height:44px;padding:3px 7px 0;font-size:20px}
.menu .mark{grid-area:1/2/3/3;background:none;padding:0 0 0 6px;--m:.56px;justify-self:start;align-self:start;filter:drop-shadow(0 2px 8px rgba(0,0,0,.6))}
.menu .pg,.menu[data-tab=ride] .pg{grid-row:2/5;padding:12px 14px}.menu[data-tab=ride] .pg{padding:4px 12px 10px;gap:4px}
.map{--rh:44px;--sx:16px}.st-name{font-size:25px;padding:7px 10px 4px}.stn[aria-checked=true] .st-name{font-size:27px}
.purse{height:40px;font-size:24px}
.menu .tk{width:100%}.tk h2{font-size:27px}.tk-main{padding:11px 13px 8px}.tk p{font-size:14px;line-height:1.25}.tk-stub{width:104px}.tk-ride .tk-stub{width:116px}.tk-ride .tk-stub b{font-size:56px}.tk-stub b{font-size:27px}
.aims{gap:3px 10px;font-size:18px;margin-top:6px}.tk-gear .bio{display:none}.tk-tags{margin-bottom:4px}
.menu .pg-lock{grid-template-columns:90px minmax(0,1fr);padding:0}.rail{padding:4px 0}.rail button{min-height:44px;padding:3px 10px 0;font-size:21px}.rail .newdot{right:6px}
.lk-head{padding:10px 12px 5px}.lk-head h2{font-size:25px}.grid{padding:4px 12px 12px;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:6px}.spots{height:60px;margin:2px 12px 5px}.spot{width:48px;height:48px}.spot canvas{width:40px;height:40px}
.menu .pg-packs{padding:12px 6px}.pg-packs h2,.pg-packs .lede{padding:0 8px}.shelf{gap:6px 4px;margin-top:8px}.pk .wrap{width:78px}.pk b{font-size:19px;margin-top:6px}
.odds{gap:3px 5px;margin-top:6px;padding:5px 0 3px}.odds .sign{width:14px;height:14px}.odds .sign.wide{width:19px}.odds b{font-size:22px}.tk .fine{margin-top:4px}
.tk-pack .tk-main{padding-inline:10px}.tk-pack .tk-stub{width:84px}
.np .buds{width:56px}.np{gap:10px}.crates{grid-template-columns:repeat(auto-fill,minmax(124px,1fr))}
.open{gap:8px;padding-block:calc(8px + var(--st)) calc(8px + var(--sb))}.open h2{font-size:28px}.op-pack{height:72vh}.op-tip{font-size:22px}
.cards{gap:12px;--w:min(150px,calc((100vh - 196px)*.7),calc((100vw - 90px)/var(--n)))}.cd-act{margin-top:6px}.cd-text{padding:6px 6px 5px;gap:3px;height:42%}.cd-text b{font-size:19px}.cd-act .btn{font-size:20px!important}.op-foot,.op-foot .btn.big{min-height:46px}.op-foot .btn.big{font-size:24px!important}
.hud{--hy:calc(10px + var(--st));--hx:calc(16px + var(--sl));--hr:calc(14px + var(--sr))}.hud-score{font-size:50px}.hud-sub{margin-top:6px;font-size:21px}.hud-line{top:calc(var(--hy) + 8px);width:34vw}.hl-ends{margin-top:11px;font-size:17px}
.hud-pause{width:46px;height:46px}.hud-speed b{font-size:60px}.has-touch .hud-speed{top:calc(var(--hy) + 54px)}.has-touch .hud-speed b{font-size:48px}
.has-touch .toast,.toast{top:calc(92px + var(--st));bottom:auto}
.hud-combo{width:calc(100vw - 440px);bottom:calc(12px + var(--sb))}.cb-names{font-size:23px}.cb-pts{font-size:36px}.cb-mult{font-size:42px}
.arc{transform:rotate(90deg) scale(.72)}.arc.tension{transform:scaleX(-1) rotate(90deg) scale(.72)}.hud-air{left:74px;font-size:32px}.hud-near{top:52%}
.call{top:23%}.call b{font-size:60px}.call.huge b{font-size:84px}.count{top:46%;width:170px;height:170px;margin:-85px}.count b{font-size:104px}.st-zone{height:72%}
.st-tip{bottom:calc(26px + var(--sb))}.tb-jump{bottom:calc(20px + var(--sb));width:108px;height:108px}.tb-grab{right:calc(124px + var(--sr));bottom:calc(8px + var(--sb));width:78px;height:78px}
.pg .lede.opt,.pg h2.opt{display:none}.flyers{gap:15px;margin-top:8px}.flyer{padding:12px 14px 8px}.flyer h3{font-size:25px}.fl-bar{height:9px;margin-top:6px}.fl-foot{margin-top:5px;font-size:14px}.fl-foot .price{font-size:22px}
.band{padding:9px 18px 5px}.band h2{font-size:32px}.ps-in{padding:14px 18px;gap:20px}.ps-btns .huge{min-height:66px;font-size:38px!important}.ps-btns .btn{min-height:48px}.ps-side .keys{display:none}
.results{grid-template-columns:52vw minmax(0,1fr);column-gap:12px}.slip{padding:14px 18px 20px}.rs-score{font-size:78px}.rs-head h2{font-size:25px}.stamp{width:92px;height:92px}.stamp .medal{width:34px;height:34px}.stamp b{font-size:24px}.rs-cols{gap:16px;margin-top:10px}.lines{font-size:14px}
.rs-act{justify-self:stretch;display:grid;grid-template-columns:1fr auto;gap:8px}.rs-act .btn{min-height:50px;padding-inline:14px!important}.rs-act .huge{grid-column:1/-1;font-size:44px!important;min-height:66px}
.ld-in{width:min(420px,calc(100vw - 64px))}.ld-in .mark{--m:.9px}.ld-in .hl-track{margin-top:32px}
}
@media (prefers-reduced-motion:reduce){.asu *,.asu *::before,.asu *::after{animation:none!important;transition-duration:.01ms!important}}
`;
