// ZIP store (uncompressed), UTF-8 names, CRC-32; no external dependency.
export function makeZip(files){
 const enc=new TextEncoder(), chunks=[], central=[];let offset=0,centralSize=0;
 const crc=bytes=>{let c=0xffffffff;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;};
 const header=(size,fields)=>{const b=new Uint8Array(size),v=new DataView(b.buffer);for(const [pos,value,width] of fields)width===2?v.setUint16(pos,value,true):v.setUint32(pos,value,true);return b;};
 for(const [name,content] of Object.entries(files)){
  const n=enc.encode(name),d=enc.encode(content),c=crc(d);
  const h=header(30,[[0,0x04034b50,4],[4,20,2],[6,2048,2],[12,33,2],[14,c,4],[18,d.length,4],[22,d.length,4],[26,n.length,2]]);
  const ch=header(46,[[0,0x02014b50,4],[4,20,2],[6,20,2],[8,2048,2],[14,33,2],[16,c,4],[20,d.length,4],[24,d.length,4],[28,n.length,2],[42,offset,4]]);
  chunks.push(h,n,d);central.push(ch,n);offset+=h.length+n.length+d.length;centralSize+=ch.length+n.length;
 }
 const count=central.length/2;return new Blob([...chunks,...central,header(22,[[0,0x06054b50,4],[8,count,2],[10,count,2],[12,centralSize,4],[16,offset,4]])],{type:'application/zip'});
}
