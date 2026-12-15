const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');

const web=path.resolve(__dirname,'..');
const sources=path.resolve(process.argv[2]||path.join(web,'..','001  3D小屋可用素材'));
const assets=path.join(web,'studio-assets');
const sorter=new Intl.Collator('zh-CN',{numeric:true,sensitivity:'base'});
const encode=parts=>parts.map(encodeURIComponent).join('/');
const manifest={inspiration:[],personal:[],notes:{}};
const imports=[];
const active=new Set();

for(const [key,folder] of [['inspiration','灵感相册'],['personal','个人相册']]){
  const dir=path.join(sources,folder);
  fs.mkdirSync(dir,{recursive:true});
  const metadata=path.join(dir,'说明.json');
  const rows=fs.existsSync(metadata)?JSON.parse(fs.readFileSync(metadata,'utf8').replace(/^\uFEFF/,'')):{};
  for(const file of fs.readdirSync(dir,{withFileTypes:true}).filter(item=>item.isFile()&&/\.(jpe?g|png|webp)$/i.test(item.name)).map(item=>item.name).sort(sorter.compare)){
    const details=rows[file]||{};
    const original=['albums',key,'full',file];
    const preview=['albums',key,'thumb',file+'.jpg'];
    const title=details.title||file.replace(/\.[^.]+$/,'').replace(/^\d+[\s_\-.、—]+/,'');
    imports.push({source:path.join(dir,file),original,preview});
    manifest[key].push({src:'studio-assets/'+encode(original),thumb:'studio-assets/'+encode(preview),title,date:details.date||'',source:details.source||''});
  }
}
const notes=path.resolve(sources,'..','书架','读书笔记');
if(fs.existsSync(notes)){
  for(const name of fs.readdirSync(notes).filter(name=>/^\d\d[-_ ].+\.(md|txt)$/i.test(name)).sort(sorter.compare)){
    const id=Number(name.slice(0,2));
    if(id>=1&&id<=9)manifest.notes[id]=fs.readFileSync(path.join(notes,name),'utf8').replace(/^\uFEFF/,'').trim();
  }
}

if(imports.length && spawnSync('ffmpeg',['-version'],{stdio:'ignore'}).status!==0){
  throw new Error('生成缩略图需要 FFmpeg。请先让 ffmpeg 在终端中可用，再运行更新命令。');
}
for(const job of imports){
  const original=path.join(assets,...job.original), preview=path.join(assets,...job.preview);
  for(const filename of [original,preview]){
    active.add(filename);
    fs.mkdirSync(path.dirname(filename),{recursive:true});
  }
  const result=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','2','-i',job.source,
    '-vf','scale=340:340:force_original_aspect_ratio=decrease','-frames:v','1','-q:v','4',preview],{encoding:'utf8'});
  if(result.status!==0) {
    if(fs.existsSync(preview))fs.unlinkSync(preview);
    console.warn('缩略图生成失败，保留原照片入口',job.source);
  }
  fs.copyFileSync(job.source,original);
}
fs.mkdirSync(assets,{recursive:true});
const catalog=path.join(assets,'albums.js');
const temporary=catalog+'.tmp';
fs.writeFileSync(temporary,'window.AlpineAlbums = '+JSON.stringify(manifest,null,2)+';\n');
fs.renameSync(temporary,catalog);
for(const album of ['inspiration','personal'])for(const kind of ['full','thumb']){
  const folder=path.join(assets,'albums',album,kind);
  if(!fs.existsSync(folder))continue;
  for(const file of fs.readdirSync(folder,{withFileTypes:true})){
    const location=path.join(folder,file.name);
    if(file.isFile()&&!active.has(location))fs.unlinkSync(location);
  }
}
console.log('灵感相册 '+manifest.inspiration.length+' 张，个人相册 '+manifest.personal.length+' 张，读书笔记 '+Object.keys(manifest.notes).length+' 篇。');
