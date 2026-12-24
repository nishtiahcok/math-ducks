'use strict';
// All artwork is drawn on a low-resolution pixel grid, including the lettering.
const canvas = document.querySelector('canvas');
let ctx = canvas.getContext('2d', {alpha:false});
let W, mid, landscape;
const H = 270, ink = '#182045', white = '#fffce9', gold = '#ffdc45';
const box = (x,y,w,h,color) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
};
function line(x,y,x2,y2,c,size=1) {
  const count = Math.max(1,Math.ceil(Math.max(Math.abs(x2-x), Math.abs(y2-y))));
  for (let i=0;i<=count;i++) box(x+(x2-x)*i/count,y+(y2-y)*i/count,size,size,c);
}
function oval(x,y,rx,ry,c) {
  for (let i=-ry;i<=ry;i++) {
    const d = Math.round(rx*Math.sqrt(1-i*i/(ry*ry)));
    box(x-d,y+i,d*2+1,1,c);
  }
}
function panel(x,y,w,h,c,cut=2) {
  box(x+cut,y,w-2*cut,h,c);
  box(x,y+cut,w,h-2*cut,c);
  if (cut>2) box(x+1,y+1,w-2,h-2,c);
}
function spark(x,y,r,c=white) {
  box(x-r,y,r*2+1,1,c); box(x,y-r,1,2*r+1,c);
  if (r>=3) box(x-1,y-1,3,3,c);
}
const glyphs = {
  А:'0e11111f111111',Б:'1f10101e11111e',В:'1e11111e11111e',Г:'1f101010101010',
  Д:'07090909091f11',Е:'1f10101e10101f',Ё:'0a001f101e101f',Ж:'1515150e151515',
  З:'1e01010e01011e',И:'11111315191111',Й:'0a041113151911',К:'11121418141211',
  Л:'0f090909090911',М:'111b1515111111',Н:'1111111f111111',О:'0e11111111110e',
  П:'1f111111111111',Р:'1e11111e101010',С:'0f10101010100f',Т:'1f040404040404',
  У:'1111110f01010e',Ф:'040e1515150e04',Х:'11110a040a1111',Ц:'12121212121f01',
  Ч:'1111110f010101',Ш:'1515151515151f',Щ:'15151515151f01',Ъ:'1818080e09090e',
  Ы:'1111111d15151d',Ь:'1010101e11111e',Э:'1e01010f01011e',Ю:'1215151d151512',
  Я:'0f11110f050911',
  A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',
  E:'1f10101e10101f',F:'1f10101e101010',G:'0f10101711110f',H:'1111111f111111',
  I:'0e04040404040e',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',
  M:'111b1515111111',N:'11191915131311',O:'0e11111111110e',P:'1e11111e101010',
  Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',
  U:'1111111111110e',V:'11111111110a04',W:'1111111515150a',X:'11110a040a1111',
  Y:'11110a04040404',Z:'1f01020408101f',0:'0e11111111110e',1:'040c040404040e',
  2:'0e11010204081f',3:'1e01010e01011e',4:'02060a121f0202',5:'1f101e0101110e',
  6:'0708101e11110e',7:'1f010204080808',8:'0e11110e11110e',9:'0e11110f01021c',
  '×':'00110a040a1100','+':'0004041f040400','−':'0000001f000000','-':'0000001f000000','=':'00001f001f0000',
  '?':'0e110102040004','!':'04040404040004','/':'01010204081010','.':'00000000000004',
  ' ':'00000000000000',':':'00040000000400'
};
function word(s,x,y,scale=1,color=white,stroke=0,weight=0) {
  s=String(s).toUpperCase();
  const pitch=6*scale+weight;
  const left=Math.round(x-(pitch*s.length-scale)/2);
  function paint(border,c,offset) {
    for(let i=0;i<s.length;i++) {
      const bits=glyphs[s[i]];
      for(let j=0;j<7;j++) {
        const mask=parseInt(bits.slice(2*j,2*j+2),16);
        for(let k=0;k<5;k++) if(mask & (16>>k))
          box(left+i*pitch+k*scale-border,y+j*scale-border+offset,scale+2*border+weight,scale+2*border,c);
      }
    }
  }
  if(stroke) { paint(stroke,ink,Math.ceil(stroke/2)); paint(stroke,ink,0); }
  paint(0,color,0);
}
// Chunky hand-lettered title, lit across each line like a painted arcade sign.
const titleLetters={
  M:[387,455,495,511,511,471,455,455,455], A:[124,254,455,455,511,511,455,455,455],
  T:[511,511,56,56,56,56,56,56,56],H:[455,455,455,511,511,455,455,455,455],
  D:[508,510,455,455,455,455,455,510,508],U:[455,455,455,455,455,455,455,254,124],
  C:[126,255,455,448,448,448,455,255,126],K:[455,462,476,504,496,504,476,462,455],
  S:[254,511,448,510,254,7,7,511,254]
};
function titleLine(s,y,palette) {
  const x = mid - (s.length*30-3)/2;
  function paint(border,dy,shade) {
    for(let i=0;i<s.length;i++) {
      titleLetters[s[i]].forEach((bits,j)=>{
        for(let k=0;k<9;k++) if(bits & (256>>k))
          box(x+i*30+k*3-border,y+j*3-border+dy,3+border*2,3+border*2,shade);
      });
    }
  }
  paint(3,5,ink); paint(3,0,ink); paint(1,4,palette[3]); paint(0,2,palette[2]);
  paint(0,0,palette[0]);
  for(let i=0;i<s.length;i++) {
    titleLetters[s[i]].forEach((bits,j)=>{
      for(let k=0;k<9;k++) if(bits & (256>>k)) {
        const px=x+i*30+k*3,py=y+j*3;
        if(j>=5) box(px,py,3,3,palette[1]);
        if(!(titleLetters[s[i]][j-1] & (256>>k))) box(px,py,3,1,'#ffffe8');
      }
    });
  }
}
function title(y) {
  titleLine('MATH',y,['#fffef1','#ffefc0','#efb578','#ac5760']);
  titleLine('DUCKS',y+36,['#ffe957','#ffc52a','#fa892d','#ce4640']);
}

function buildLandscape(){
  landscape=document.createElement('canvas');
  landscape.width=W; landscape.height=H;
  const screen=ctx;
  ctx=landscape.getContext('2d');
  let seed=317;
  function rand(n) { seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(n*seed/4294967296); }
  const pick=a=>a[rand(a.length)];
  const sky=['#469af0','#4ea6f5','#56b3fa','#60bdff','#69c7ff','#73d0ff','#81d9ff','#92e1ff','#a2e8ff','#b6edff','#caf3ff','#dcf9ff'];
  sky.forEach((c,i)=>box(0,i*14,W,14,c));
  function cloud(x,y,s) {
    const puffs=[[0,0,9],[10,-5,12],[23,-12,16],[38,-5,11],[50,-2,8],[57,1,5]];
    for (const [dy,c] of [[4,'#94d4fa'],[2,'#c7efff'],[0,'#fffef2']]) {
      for (const [dx,h,r] of puffs)
        oval(x+dx*s,y+(h+dy)*s,Math.round(r*s),Math.max(1,Math.round(r*s*.8)),c);
      box(x-6*s,y+dy*s,66*s,5*s,c);
    }
    for (let i=0;i<8;i++) box(x+rand(83*s)-14*s,y+9*s+rand(5),rand(16)+2,1,'#d7f6ff');
  }
  cloud(mid-49,110,.48);cloud(mid+53,100,.42);
  cloud(mid-181,55,1.05);cloud(mid+109,41,.82);
  cloud(mid-229,115,1.45);cloud(mid+110,119,1.55);
  cloud(mid-103,130,.75);cloud(mid+30,132,.75);
  for(let i=0;i<Math.floor(W/120);i++){
    cloud(mid-300-i*112,65+rand(42),1.5);cloud(mid+212+i*112,57+rand(40),1.35);
  }
  // Successive blue ridges above the lake, with cool shadow and sunlit facets.
  function mountain(cx,peak,r) {
    for(let i=-r;i<=r;i++){
      const y=Math.round(peak+Math.abs(i)*.68+Math.sin(i*.27)*1.3+Math.sin(i*.11)*2+rand(2));
      if(y>184) continue;
      box(cx+i,y,1,190-y,'#539acc');
      const ridge=peak+Math.abs(i)*1.4+Math.sin(i*.4)*3;
      if(i<0) box(cx+i,y,1,Math.min(190-y,Math.max(1,ridge-y)),'#74b9dd');
      if(Math.abs(i)<18) box(cx+i,y,1,Math.max(0,peak+11-y+Math.sin(i*.75)*3),i<0?'#d8f6ff':'#a3d8ef');
    }
  }
  for(let i=-Math.ceil(W/140);i<=W/140;i++) mountain(mid+i*70-14,117+rand(20),85);
  for(let layer=0;layer<3;layer++){
    const [base,highlight,shade]=[
      ['#4099a6','#55b8ac','#36869f'],['#309783','#62c58c','#237e81'],['#66bc56','#abe35e','#439f60']
    ][layer];
    for(let x=0;x<W;x++){
      const d=x-mid;
      const y=Math.round(152+layer*11+Math.sin(d*.034+layer*2)*6+Math.cos(d*.057+layer)*3-Math.min(1,Math.abs(d)/mid)*12);
      box(x,y,1,192-y,base);
      box(x,y,1,3+rand(4),highlight);
      for(let j=0;j<3;j++) box(x,y+rand(11),rand(4)+1,1,pick([highlight,base,shade]));
      if(layer<2 && rand(7)===0) {
        const h=4+rand(10);
        for(let j=0;j<h;j++) box(x-Math.floor(j/3),y-h+j,1+2*Math.floor(j/3),1,base);
      }
    }
  }
  // The far shore and bands of ripples.
  box(0,188,W,3,'#298481');box(0,191,W,2,'#f9df84');
  for(const [y,c] of [[193,'#a8f4eb'],[196,'#65dedc'],[202,'#36c1da'],[212,'#20a9d1'],[224,'#1989c1'],[238,'#226da3']]) box(0,y,W,H-y,c);
  for(let i=0;i<W;i++) {
    let y=193+rand(50);
    box(rand(W),y,2+rand(13),1,pick(['#91f2ef','#369acf','#44d5dd','#c2fff1']));
  }
  function clump(x,y,r,colors) {
    const [dark,base,light,hi]=colors;
    oval(x,y,r,r,dark);
    oval(x-1,y-2,r-1,r-2,base);
    for(let i=0;i<r*3;i++){
      const dx=rand(2*r)-r;
      const dy=-Math.round(Math.sqrt(r*r-dx*dx))+rand(r);
      const c=dy<-r*.56 ? light:base;
      const radius=2+rand(Math.ceil(r*.27));
      oval(x+dx,y+dy,radius,Math.ceil(radius*.7),c);
      if(rand(2)) box(x+dx-1,y+dy-2,3+rand(3),2,dy<-r*.65?hi:light);
    }
  }
  const leaves=['#125359','#19765a','#349951','#70bd42'];
  const sunLeaves=['#19664e','#348a43','#71b938','#b1df43'];
  function tree(){
    const x=Math.round(Math.min(38,W*.064));
    // Bent trunk with exposed roots and raised branches.
    for(let y=42;y<=208;y++){
      const w=10+Math.max(0,y-180)*.75;
      const u=x+Math.sin(y*.049)*4;
      box(u-w,y,2*w,1,'#3f2a40');
      box(u-w*.6,y,w*1.35,1,'#73403a');
      box(u+w*.32,y,w*.55,1,'#a55b38');
      box(u+w*.60,y,w*.23,1,'#e58c43');
      if(rand(4)) box(u+rand(6)-4,y,2,1,'#572f35');
    }
    for(const [dx,dy] of [[47,94],[-36,73],[27,46]]) {
      line(x-6,124,x+dx-5,dy, '#3f2a40',11);
      line(x-3,124,x+dx-4,dy, '#945032',7);
      line(x,122,x+dx-1,dy, '#c6783b',3);
    }
    for(const [dx,dy,r] of [[-25,88,31],[3,80,30],[36,86,26],[56,81,18],[22,62,28],[-13,39,39],[26,33,24],[4,12,30]]) clump(x+dx,dy,r,leaves);
    for(let i=0;i<34;i++){
      const dx=rand(63), dy=rand(65);
      clump(x+dx-10,23+dy,5+rand(9),leaves);
    }
    for(const [dx,dy,r] of [[62,62,15],[47,51,19],[15,40,25],[-15,24,29],[12,3,23]]) clump(x+dx,dy,r,sunLeaves);
  }
  for(let side=0;side<2;side++) {
    ctx.save();
    if(side) {ctx.translate(W,0);ctx.scale(-1,1);}
    const bank=Math.round(W*.29);
    for(let i=0;i<bank-14;i+=10){
      const h=16+rand(29)+Math.round((bank-i)*.3);
      for(let j=0;j<h;j++) {
        const w=Math.floor(j*.24*(.72+.28*(j%10)/9));
        box(i-w,196-h+j,w+1,1,'#25805c');box(i,196-h+j,w+1,1,'#17635b');
      }
    }
    for(let i=0;i<bank-8;i+=9) clump(i,189,6+rand(8),sunLeaves);
    for(let i=0;i<bank;i++) {
      const y=212-18*i/bank+Math.sin(i/11)*2;
      box(i,190,1,y-188,'#185552');box(i,189,1,y-190,'#409747');box(i,188-rand(3),1,6,'#a6d83d');
      if(!rand(3))box(i,y+3,rand(10),1,'#8ceccc');
    }
    if(side) ctx.translate(-8,-3);
    tree();
    if(side) ctx.translate(8,3);
    for(let i=0;i<bank*.7;i+=13) clump(i,210,10+rand(10),leaves);
    ctx.restore();
  }
  for(let x=0;x<W;x++){
    const d=Math.abs(x-mid)/mid;
    const y=234-17*d*d+Math.cos(x*.06)*2;
    box(x,y,1,H-y,'#246341');box(x,y,1,12+rand(6),'#53ac31');
    box(x,y,1,5+rand(5),'#a6d92b');
    for(let i=0;i<4;i++) {
      const h=2+rand(9);
      line(x,y+rand(3),x+rand(9)-4,y-h,pick(['#7ecc2b','#60af27','#bce438']));
      const k=y+15+rand(29);
      line(x,k+4,x+rand(8)-4,k-rand(10),pick(['#3f992f','#22723d','#126044','#81c126']),2);
    }
  }
  for(let side=0;side<2;side++){
    ctx.save();if(side){ctx.translate(W,0);ctx.scale(-1,1);}
    for(let i=0;i<Math.min(115,W*.25);i+=4) {
      const y=243+rand(27),h=10+rand(40)*Math.pow(1-i/120,2);
      let dx=rand(20)-10;
      line(i,y,i+dx,y-h,pick(['#124e43','#207246','#399a34']),3);
      line(i,y,i+dx,y-h,'#87c736');
      if(rand(4)===0) {
        const u=Math.round(i+dx);
        box(u,y-h-18,1,20,'#773d29');panel(u-2,y-h-15,5,14,'#5d3130',1);box(u-1,y-h-14,2,10,'#b55a2c');
      }
    }
    for(let i=0;i<20;i++) {
      const x=rand(Math.round(W*.32)),y=228+rand(41);
      const c=pick(['#fff9d9','#ffab36','#ff7261','#fff9d9']);
      line(x,y,x-1,y+6,'#275e34');box(x-2,y,5,2,c);box(x-1,y-2,3,5,c);box(x,y,1,1,'#ffb900');
    }
    ctx.restore();
  }
  ctx=screen;
}

function water(t) {
  ctx.drawImage(landscape,0,0);
  for (let i=0;i<26;i++) {
    const x=mid+Math.round(Math.cos(i*13.8)*W*.19);
    const y=197+(i*7)%27;
    const r=Math.round(2*Math.sin(i+t*2.7));
    if(r>0) spark(x,y,r);
  }
  for(let i=0;i<15;i++) {
    const x=(W+ i*37+t*(2+i%4))%W;
    const y=173+Math.sin(i+t)*5+i*5;
    box(x,y,1,1,'#ffffa6');
  }
}

const plumage = {
  x:ink, g:'#09685d', t:'#10a66d', l:'#58d54c', a:'#a3f16c', w:'#fffce5',
  s:'#adc2d7', b:'#5474a0', o:'#f78025', y:'#ffcd34', h:'#fff184',
  r:'#d9373e', f:'#ff6842', d:'#843d38', n:'#bc6435', c:'#ee9b51',
  p:'#3362b6', q:'#49b8fb', k:'#0e1731'
};
function sprite(x,y,rows,colors=plumage) {
  for(let j=0;j<rows.length;j++) for(let i=0;i<rows[j].length;i++){
    const c=colors[rows[j][i]];
    if(c) box(x+i,y+j,1,1,c);
  }
}
const head=[
 '    xx  xx',
 '    xlxxxlxxxxx',
 '   xxtlllaaaallxx',
 '   xttlllllllllltx',
 '  xgtttttllttttttx',
 '  xgtttttttttxxxttx',
 ' xggttttttttxwwwxtx',
 ' xggttttttttxwkwwtx',
 ' xggttttttttxwkkwtxxxx',
 ' xgggtttttttxwkkwxhhhyyyxx',
 ' xggggtttttttxwwxyyyyyyyyyx',
 ' xgggggtttttttxyyyooooooox',
 '  xgggggtttttttxxdxxxxxxx',
 '  xgggggggttttttxroooyx',
 '   xggggggggttgggxxxxx',
 '    xxgggggggggx',
 '      xxxxxxxxx'
];
const body=[
 '   xx          xxxxxxxxxxxx',
 ' xxwwxxx   xxxxwwwwwwwwwwwwxx',
 ' xssswwwxxxwwwwwwwwwwwwwwwcccxx',
 '  xssssswwwwwwwwwwwwwwwwcccnnnx',
 '   xxxbswwwwwwwwwwwwwwwcccnnnnx',
 '    xbbssswwwwwwwwwwwwcccnnnnnx',
 '     xxbbsssswwwwwwwwcccnnnnndx',
 '       xxbbssssssssssccnnnnddx',
 '        xxxbbssssssssnnnnddxx',
 '           xxbbbssssbbdddxx',
 '             xxxxxxxxxxxx'
];
const wings=[
 [
 'xx','xwxx','xwwwxxx',' xsswwwxx',' xxsswwwwxx','xwwssswwwwwxx',
 ' xwwwwssswwwwx','  xsssswwwwwwwx','  xxwwwwwwwwwwx','   xssssswwwwwsx',
 '    xxqqqsswwwsx','      xppqqsssx','       xxxppbx','          xxx'
 ],[
 '   xxxxxxxxxxx',' xxwwwwwwwwwwwxx','xwwsssssssswwwwwx',' xwwwwwwwwwwwwwsx',
 '  xssssssswwwwwsx','   xxqqqqssssssx','     xppppbbbbx','      xxxxxxxx'
 ],[
 '      xxxxxx','    xxwwwwwwx','   xwwwwwwwwx','  xwwwwwwswssx',' xwwwwssswssx',
 'xwwssswwssqpx','xsswwwwssqpx',' xwwwwssqpx','xwwwssxppx','xwssxx xx','xxxx'
 ]
];
// Cache whole frames so scaled pixels never leave transparent seams.
const duckFrames = new Map();
function duck(x,y,t,direction=1,size=1,pose='fly'){
  const flap=[0,1,2,1][Math.floor(t*9)%4];
  const id=pose+flap;
  if(!duckFrames.has(id)) duckFrames.set(id,drawFrame(flap,pose));
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));ctx.scale(direction,1);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(duckFrames.get(id),Math.round(-24*size),Math.round(-15*size),Math.round(48*size),Math.round(30*size));
  ctx.restore();
}
function drawFrame(flap,pose) {
  const frame=document.createElement('canvas'), screen=ctx;
  frame.width=48;frame.height=30;
  ctx=frame.getContext('2d');
  if(pose==='fly') {
    sprite(17,flap===0?0:6,['xx','xwxx','xsswx',' xsswx',' xssswx','  xsssx','   xsssx','    xsssx','    xsssx','     xxxx']);
  }
  sprite(4,21,['   xxxxxxxx','  xyyyooooox',' xooooxxxxx',' xxxx']);
  sprite(0,15,body);
  sprite(22,4,head);
  sprite(20,17,['  xxffxx',' xxrffffxxxxxx','xrrxxrrrfffffx','xxx  xxxxxrrx','          xx']);
  if(pose==='hit'){
    box(33,9,7,6,'#10a66d');
    line(34,9,38,13,ink);line(38,9,34,13,ink);
  }
  if(pose==='cool'){
    sprite(27,10,['xxxxxxxxxxxxxxx','xkwwkkxxkwkkkx',' xkwkkxxkkkkkx',' xkkkxxxxxkkx','  xxx     xx']);
  }
  const wing=pose==='cool'?0:pose==='hit'?1:flap;
  sprite([7,5,9][wing],[5,14,17][wing],wings[wing]);
  ctx=screen;
  return frame;
}
function sparkleField(t) {
  for(const [x,y,i] of [[-80,38,0],[79,52,1],[-92,121,3],[92,113,4],[-107,55,2],[60,124,5],[-58,18,3],[59,21,0]]) {
    const r=Math.round(2+Math.sin(t*3+i));
    spark(mid+x,y,r+1,white);
    spark(mid+x,y,r-1,'#ffec58');
  }
}

// Spotted retriever. The ears, paws, muzzle and tail move independently.
// Render at native pixel size before scaling the whole character.
const dogCanvas=document.createElement('canvas');
dogCanvas.width=136;
dogCanvas.height=104;
const coat='#fff8e4', shadowFur='#b4b1b8', blackFur='#252339', earLight='#41394b';
function spottedHead(t,pose) {
  const sway=Math.round(2*Math.sin(10*t));
  const blink=(t%3.2)<.11;
  // Far ear, skull and long, tapered muzzle.
  oval(14,6+sway,8,15,ink);
  oval(14,6+sway,6,13,blackFur);
  oval(0,-2,18,17,ink);
  oval(0,-2,16,15,shadowFur);
  oval(1,-3,15,14,coat);
  oval(7,8,12,12,ink);
  oval(7,8,10,11,shadowFur);
  oval(6,5,11,11,coat);
  oval(12,15,10,8,ink);
  oval(12,14,9,7,coat);
  oval(10,10,8,7,coat);
  // Distinct irregular patches, flecks and brows from the reference.
  for(const [x,y,r] of [[-8,-12,3],[-5,-11,2],[-2,-16,1],[4,-15,2],[8,-13,1],[11,-8,2],
      [-9,-3,3],[-6,-4,2],[-6,5,2],[-3,8,1],[4,-9,2],[3,-7,1],[4,-2,1],
      [6,3,1],[3,7,1],[9,9,1],[1,11,1],[6,14,1],[10,5,1],[14,7,1],[-1,-10,1]]) {
    if (r===1) box(x,y,2,2,blackFur);
    else oval(x,y,r,r-1,blackFur);
  }
  for(const [x,y] of [[-4,0],[12,-2]]) {
    if(blink){
      box(x-3,y,7,1,ink);
    } else {
      oval(x,y,4,4,ink); oval(x,y,3,3,'#724334');
      oval(x+1,y-1,2,3,'#181527');box(x-1,y-2,2,2,'#fff');
      box(x+1,y+2,1,1,'#e1a559');
    }
  }
  // Near ear with a feathered tip.
  const tip=-17-sway;
  line(-16,-8,tip-3,10,ink,8);
  oval(-15,1,7,12,ink); oval(tip,11,7,10,ink);
  oval(-15,1,6,11,blackFur);oval(tip,10,6,10,blackFur);
  line(-16,-6,tip-3,10,earLight,2);
  line(-14,4,tip+2,14,earLight,1);
  line(tip-4,13,tip-3,21,ink,2);
  if(pose==='carry'){
    duck(16,23,t,1,1.22,'hit');
    oval(12,17,8,4,coat);
    box(7,20,2,2,white);box(15,20,2,2,white);
  } else {
    line(5,16,8,19,ink,2);line(9,19,14,17,ink,2);
    if(pose!=='sniff'){
      oval(10,21,4,5,ink);
      oval(10,22,3,4,'#f97773');
      box(10,20,1,4,'#c64456');
    }
  }
  oval(15,13,7,5,ink);
  oval(15,12,6,4,blackFur);
  box(12,10,5,2,'#625666');box(12,10,2,1,'#aaa1a0');
  box(11,14,2,1,'#100e1a');box(17,14,2,1,'#100e1a');
}
const headCanvas=document.createElement('canvas');
headCanvas.width=100;
headCanvas.height=72;
function dog(x,ground,t,scale=1,pose='happy',dir=1) {
  const screen=ctx;
  ctx=headCanvas.getContext('2d');
  ctx.clearRect(0,0,100,72);
  ctx.save();
  ctx.translate(39,26);
  spottedHead(t,pose);
  ctx.restore();
  ctx=dogCanvas.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  ctx.clearRect(0,0,dogCanvas.width,dogCanvas.height);
  ctx.save();
  ctx.translate(66,95);
  const step=Math.sin(t*12);
  const gait=pose==='run'?step:pose==='dance'?Math.sin(t*8):0;
  const wag=Math.round(6*Math.sin(15*t));
  // Sweeping spotted tail.
  for(const [n,c] of [[6,ink],[4,coat]]) {
    line(-31,-25,-43,-28+wag,c,n);
    line(-43,-28+wag,-52,-39+wag,c,n);
  }
  box(-45,-28+wag,5,5,blackFur);
  function leg(x,d,near) {
    const lift=Math.max(0,d)*6, dx=Math.round(6*d);
    const y=-6-lift;
    line(x-4,-23,x-4+dx,y-3,ink,8);
    line(x-2,-23,x-2+dx,y-3,near?coat:shadowFur,5);
    oval(x+dx+2,y,6,4,ink);oval(x+dx+2,y,4,2,near?coat:shadowFur);
    box(x+dx-1,y-7,3,3,blackFur);
    box(x+dx+3,y,1,3,shadowFur);
  }
  leg(-19,gait,false);leg(14,-gait,false);
  oval(-9,-25,26,14,ink);oval(-9,-25,24,12,shadowFur);
  leg(-26,-gait,true);leg(5,gait,true);
  oval(-10,-27,24,12,ink); oval(-10,-27,22,10,'#c6874c');
  oval(-12,-29,20,8,'#edbb78');
  line(-18,-36,-20,-19,'#69473d',3);
  line(-13,-36,-15,-19,'#ffe0a2',2);
  oval(9,-27,11,13,ink); oval(9,-28,9,12,coat);
  oval(6,-26,2,2,blackFur);box(12,-21,2,2,blackFur);
  line(1,-33,14,-30,ink,6);line(1,-32,14,-29,'#e74139',4);
  oval(10,-27,3,3,ink);oval(10,-27,2,2,gold);
  const sniff=pose==='sniff'?Math.max(0,Math.sin(t*2))**.6:0;
  ctx.translate(Math.round(10+sniff*7),Math.round(-48+20*sniff+1.5*Math.cos(t*6)));
  if(sniff) ctx.rotate(.37*sniff);
  if(pose==='dance') ctx.rotate(.18*gait);
  ctx.drawImage(headCanvas,-39,-26);
  ctx.restore();
  ctx=screen;
  ctx.save();
  ctx.translate(Math.round(x),Math.round(ground));
  ctx.scale(dir,1);
  ctx.drawImage(dogCanvas,Math.round(-66*scale),Math.round(-95*scale),Math.round(136*scale),Math.round(104*scale));
  ctx.restore();
}
function bush(x,y,t) {
  for(let i=-5;i<=5;i++){
    const u=x+i*8, v=y+Math.abs(i)*1.6+Math.sin(i*12)*2;
    oval(u,v,13,9,'#155447');
    oval(u,v-3,11,8,'#287d3d');
    oval(u-1,v-6,9,5,'#56af2d');
    box(u-4,v-10,6,2,'#a2d934');
    line(u,v-5,u+2*Math.sin(4*t+i),v-10-(i%3)*2,'#8bd129',2);
  }
}
function retrieve(x,age,t,hit){
  const progress=Math.max(0,Math.min(1,(age-.6)/1.23));
  const rise=Math.min(1,progress*4,(1-progress)*5);
  const y=298-67*(1-(1-rise)**2);
  const center=Math.max(64,Math.min(W-64,x));
  const dir=center<mid?1:-1;
  ctx.save();
  ctx.beginPath();ctx.rect(0,0,W,230);ctx.clip();
  dog(center-dir*10,y,t,1.35,hit?'carry':'happy',dir);
  if(!hit && progress>.25 && progress<.8) {
    const px=center-dir*30,py=y-70+Math.sin(t*26)*5;
    line(px-dir*9,y-27,px-4,py,ink,9);
    line(px-dir*9+2,y-27,px-2,py,coat,5);
    oval(px,py,7,6,ink);oval(px,py,5,4,coat);
    spark(center+dir*36,147,3,gold);
    word('?',center+dir*40,125,2,white,2);
  }
  ctx.restore();
  bush(center,231,t);
}

function confetti(t) {
  const colors=['#ff6458',gold,'#2fb55b',white,'#8a43ba'];
  for(let i=0;i<53;i++){
    const x=mid+((i*73)%264)-132+8*Math.sin(t*3+i);
    const y=(t*(29+i%11)+37*i)%150-8;
    box(x,y,2,2+Math.round(Math.cos(i+t*6)),colors[i%colors.length]);
  }
}
function trophy(x,y) {
  for(const dir of [-1,1]){
    oval(x+dir*16,y+11,10,10,ink);
    oval(x+dir*16,y+11,8,8,gold);
    oval(x+dir*16,y+11,5,5,'#8bd6ef');
  }
  panel(x-7,y+24,14,15,ink);
  box(x-4,y+25,8,12,'#ffb334');
  oval(x,y+12,17,17,ink);oval(x,y+12,15,15,'#ed8729');
  oval(x-2,y+11,13,14,gold);
  panel(x-20,y-3,40,9,ink);
  box(x-18,y-1,36,5,gold);
  box(x-15,y,20,2,white);
  word('1',x,y+8,2,ink);
  panel(x-16,y+35,32,10,ink);
  box(x-12,y+37,24,3,gold);
}
function fireworks(t) {
  const colors=['#ff5980','#ffef54','#87ff9a','#fbfbff'];
  for(let j=0;j<5;j++) {
    const age=(t+j*.39)%1.95;
    const x=mid+[-86,94,-36,43,0][j], y=[57,62,35,34,51][j];
    const c=colors[j%4];
    if(age<.4){
      const py=y+(1-age/.4)*95;
      line(x,py,x,py+8,gold); spark(x,py,2);
    } else {
      const dt=age-.4;
      for(let i=0;i<20;i++){
        const a=i*Math.PI/10, d=(i%2?34:48)*(1-Math.exp(-dt*2));
        const px=x+d*Math.cos(a),py=y+d*Math.sin(a)+14*dt*dt;
        if(dt<.52) line(px,py,px-Math.cos(a)*5,py-Math.sin(a)*5,c,2);
        if(dt<1.17 || (i+j)%3===0) spark(px,py,dt<.9?2:1,dt<.42?white:c);
      }
    }
  }
}
function finale(scene,t,age){
  const phase=age%4;
  const bounce=Math.abs(Math.sin(t*5));
  const feet=135-10*bounce;
  switch(scene){
    case 'miss':
      duck(mid,87+5*Math.sin(t*5),t,1,2.4,'cool');
      spark(mid-59,73,3);spark(mid+58,62,3,gold);
      break;
    case 'cape': {
      // The cape trails the run-up, then streams behind the ascending dog.
      const rise=Math.max(0,phase-1.9);
      const x=mid-55+phase*24+rise*rise*18;
      const y=feet-45*rise*rise;
      for(let i=0;i<94;i++){
        const top=y-65+i*.05+Math.sin(i*.14-t*9)*i*.09;
        box(x-i,top,1,7+i*.29,ink);
        if(i<92) {
          box(x-i,top+2,1,3+i*.29,'#fa3333');
          box(x-i,top+4+i*.16,1,1+i*.09,'#b82f46');
          box(x-i,top+2,1,2,'#ff9348');
        }
      }
      dog(x,y,t,1.4,'run');
      for(let i=0;i<6;i++) spark(x-90-i*6,y-38+Math.sin(i*8)*10,2,gold);
      break;
    }
    case 'dance':
      dog(mid,135-17*bounce,t,1.35,'dance',Math.floor(phase*2)%2?-1:1);
      for(const dir of [-1,1]){
        duck(mid+dir*99,94+15*bounce,t,-dir,1.52);
        const x=mid+dir*86, y=41+8*Math.cos(t*5);
        oval(x,y,4,3,ink);box(x+2,y-14,2,14,ink);box(x+2,y-14,7,3,ink);
        spark(x-dir*15,y+7,3,gold);
      }
      break;
    case 'airlift': {
      const lift=Math.max(0,phase-1.55);
      const y=136-36*lift*lift;
      const dx=Math.max(0,1.55-phase)*62;
      dog(mid,y,t,1.16,'run');
      for(const dir of [-1,1]){
        const x=mid+dir*(42+dx);
        duck(x,y-79-dx*.29+3*Math.sin(t*9),t,-dir,1.37);
        if(lift>0) {
          line(x-dir*10,y-69,mid+dir*21,y-40,ink,3);
          line(x-dir*10+1,y-69,mid+dir*21+1,y-40,gold);
        }
      }
      break;
    }
    case 'cup':
      confetti(t);
      dog(mid-23,feet,t,1.45);
      trophy(mid+64,66-8*bounce);
      spark(mid+84,58-8*bounce,4);
      spark(mid+37,79-8*bounce,3);
      break;
    case 'passengers':
      dog(mid,feet,t,1.18,'run');
      for(let i=0;i<3;i++){
        const hop=Math.max(0,1+i*.7-phase);
        duck(mid+11+Math.sin(t*7+i)*3,feet-85-i*16-hop*115,t,i%2?1:-1,.75);
      }
      break;
    case 'fireworks':
      fireworks(age);
      dog(mid,feet,t,1.26,'dance');
      for(const dir of [-1,1]) duck(mid+dir*88,110-14*bounce,t,-dir,1.07,'cool');
      break;
  }
}

// Arcade keys share one bevel and pressed state with the overlaid native buttons.
function arcadeKey(el,x,y,w,h,face='#fff3c9') {
  const down=el.matches(':active');
  panel(x,y,w,h,ink,4);
  panel(x+2,y+2,w-4,h-4,'#405283',3);
  const top=y+(down?5:2);
  panel(x+2,top,w-4,h-7,face,3);
  box(x+5,top+1,w-10,1,white);
  return top+Math.floor((h-7)/2);
}
function micIcon(x,y,c) {
  panel(x-4,y-12,9,15,c,2);
  box(x-8,y-4,2,7,c);box(x+7,y-4,2,7,c);
  box(x-7,y+3,15,2,c);box(x-5,y+5,11,2,c);
  box(x-1,y+7,3,4,c);box(x-6,y+11,13,2,c);
}
function keyboardIcon(x,y,c) {
  panel(x-14,y-10,29,20,c,2);
  for(let i=0;i<5;i++)for(let j=0;j<2;j++)box(x-11+i*5,y-7+j*5,3,3,white);
  box(x-7,y+4,15,3,white);
}
function eraseIcon(x,y) {
  for(let i=-8;i<=8;i++)box(x-12+Math.abs(i),y+i,23-Math.abs(i),1,ink);
  line(x-2,y-4,x+5,y+3,white,2);
  line(x+5,y-4,x-2,y+3,white,2);
}
