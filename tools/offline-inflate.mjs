// Serialized into the isolated game. Decode only the packer's trusted raw
// DEFLATE stream (RFC 1951) so offline Safari needs no decompression API.
export function inflateOffline(base64, length) {
 const input=atob(base64), out=new Uint8Array(length)
 let bit=0, at=0
 function read(n){
  const i=bit>>3, offset=bit&7
  bit+=n
  if(bit>input.length*8)throw Error('Incomplete offline package')
  return ((input.charCodeAt(i)|input.charCodeAt(i+1)<<8|input.charCodeAt(i+2)<<16)>>>offset)&((1<<n)-1)
 }
 // Canonical code lengths, most significant bit first within each code.
 function alphabet(lengths){
  const rows=Array.from({length:16},()=>[])
  lengths.forEach((n,i)=>{if(n)rows[n].push(i)})
  return ()=>{
   let code=0
   for(let n=1;n<=15;n++){
    code=2*code+read(1)
    if(code<rows[n].length)return rows[n][code]
    code-=rows[n].length
   }
   throw Error('Bad offline code')
  }
 }
 const base=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258]
 let last
 do{
  last=read(1)
  const type=read(2)
  if(type===0){
   bit=(bit+7)&~7
   const size=read(16)
   if((size^read(16))!==65535)throw Error('Bad raw block')
   for(let i=0;i<size;i++)out[at++]=read(8)
   continue
  }
  let next,distance
  if(type===1){
   next=alphabet(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8))
   distance=alphabet(Array(32).fill(5))
  }else if(type===2){
   const count=257+read(5), total=count+1+read(5), size=4+read(4)
   const codes=[],lengths=[]
   for(const i of [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15].slice(0,size))codes[i]=read(3)
   const symbol=alphabet(codes)
   while(lengths.length<total){
    const n=symbol()
    if(n<16)lengths.push(n)
    else{
     const repeat=n===16?3+read(2):n===17?3+read(3):11+read(7)
     lengths.push(...Array(repeat).fill(n===16?lengths[lengths.length-1]:0))
    }
   }
   next=alphabet(lengths.slice(0,count));distance=alphabet(lengths.slice(count))
  }else throw Error('Bad offline block')
  for(;;){
   const code=next()
   if(code===256)break
   if(code<256){out[at++]=code;continue}
   const k=code-257, size=base[k]+read(k<8||k===28?0:(k>>2)-1)
   const d=distance(), extra=(d>>1)-1
   const back=d<4?d+1:1+((2+(d&1))<<extra)+read(extra)
   if(back>at||at+size>length)throw Error('Invalid offline span')
   for(let j=0;j<size;j++){out[at]=out[at-back];at++}
  }
 }while(!last)
 if(at!==length)throw Error('Offline size mismatch')
 return new TextDecoder().decode(out)
}
