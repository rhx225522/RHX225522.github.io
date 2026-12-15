(() => {
  const W=window.Alpine;
  const asset=(name)=>'studio-assets/'+name;
  const names=['存在主义心理治疗','小女生职场修行记','你想活出怎样的人生','了凡四训','当下的力量','刻意练习','三体','娱乐至死','卡拉马佐夫兄弟'];
  const books=names.map((title,i)=>({id:i+1,title,cover:asset('books/'+(i+1)+'.jpg')}));
  const folder=(id,name)=>asset('projects/'+id+'/'+name);
  const images=(id,length)=>Array.from({length},(_,i)=>({src:folder(id,(i+1)+'.jpg'),title:'作品图 '+(i+1)}));
  const video=(id,name='film')=>folder(id,name+'.mp4');
  const link=(title,url)=>({title,url});
  const posts=[
    link('千亩荷塘夏日趣，浅水捉鱼欢乐多','https://v.douyin.com/NQM_4WeLVmw/'),
    link('探访七贤庄，追寻八办红色记忆','https://v.douyin.com/kf-5PdMFCgQ/'),
    link('微信视频号 · 人物采访','https://weixin.qq.com/sph/AkWr5mOc4d'),
    link('小红书 · 大广赛国二作品复盘','https://xhslink.cn/o/4Vdv3PUvUOE')
  ];
  const projects=[
    {id:'01',title:'黑眼圈求职记',category:'影视与影像',kind:'HBN 眼霜影视广告',award:'大广赛国赛二等奖',summary:'一支 30 秒影视广告。把熬夜、简历和面试写进求职故事，让咖啡因眼霜的使用场景进入剧情。',role:'独立完成创意、脚本、分镜、AI 动画生成和剪辑。',videos:[['正式成片',video('01')]],links:[posts[3]]},
    {id:'02',title:'永远在线的 AI 搭子',category:'数据与交互',kind:'交互式数据新闻',summary:'从 8,563 份问卷出发，探索年轻人与 AI 陪伴的关系。',role:'独立完成选题、清洗、叙事、可视化、网页和上线。',videos:[['作品讲解',video('02')]],links:[link('打开交互式数据新闻','https://rhx225522.github.io/ai-teens-emotional-boundary/')]},
    {id:'03',title:'长乐塬',category:'文化与设计',kind:'抗战工业遗址 IP 与文创',award:'新文科创意大赛校金奖',summary:'为宝鸡长乐塬抗战工业遗址设计角色、文创和研学故事。',role:'完成角色形象、视觉系统、文创延展和动画。',photos:images('03',13),videos:[['研学 · 中文',video('03','study-cn')],['研学 · 英文',video('03','study-en')],['故事 · 中文',video('03','story-cn')],['故事 · 英文',video('03','story-en')]]},
    {id:'04',title:'阿影',category:'影视与影像',kind:'AI 古风短剧',summary:'约 2 分 10 秒的古风叙事短片，以宫廷夜色和人物对峙串起故事。',role:'独立完成剧本、分镜规划、生图、配音和剪辑。',videos:[['完整短剧',video('04')]],story:true},
    {id:'05',title:'被尘封的老舍神作——猫城记',category:'影视与影像',kind:'知识类短视频',summary:'以真人出镜和 AI 画面讲解老舍的讽喻小说《猫城记》。',role:'整理资料、撰写讲稿、出镜及后期。',videos:[['观看成片',video('05')]]},
    {id:'06',title:'冬之旅',category:'文化与设计',kind:'数智插画集',summary:'舒伯特二十四首艺术歌曲对应二十四幅插画，中德双语，共四十九页。',role:'负责插画生成、文本整理、版式与视觉系统。',photos:images('06',8),pdf:folder('06','winter.pdf')},
    {id:'07',title:'遇虹桥',category:'传播与运营',kind:'文旅、亲子与红色研学',summary:'用亲子游、研学和人物采访呈现不同的文旅内容。',links:posts.slice(0,3)},
    {id:'08',title:'大广赛国二作品分享',category:'传播与运营',kind:'小红书创作复盘',summary:'记录《黑眼圈求职记》从实拍方案转向 AI 制作后，如何解决角色形象与镜头连续性。',links:[posts[3]]},
    {id:'09',title:'鹿母题纹样设计',category:'文化与设计',kind:'传统纹样与四方连续',summary:'以鹿的传统寓意为线索，探索七种单幅风格和四套四方连续纹样。',role:'绘制母题，筛选并整理纹样。',photos:images('09',12)},
    {id:'10',title:'50 秒 AI 诗意叙事短片',category:'影视与影像',kind:'AI 图像叙事',summary:'先构思连续画面，再以三句诗连接前后段。整体采用拉斐尔前派和维多利亚油画质感。',videos:[['观看成片',video('10')]]}
  ];
  projects.forEach((project)=>{
    const coverId=project.id==='08'?'01':project.id;
    project.cover=project.photos?.[0]?.src || (project.id==='07'?null:folder(coverId,'cover.jpg'));
  });
  const story=Array.from({length:window.AlpineStoryCount||0},(_,i)=>({src:asset('story/'+(i+1)+'.jpg'),title:'《阿影》分镜 '+(i+1)}));
  W.studioData={asset,books,projects,story,posts,albums:window.AlpineAlbums||{inspiration:[],personal:[],notes:{}}};
})();
