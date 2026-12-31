// Style A faces: one 128px tile per crew member and general in crew-faces.webp, 10 across.
// The battle Crew row uses crewFace(); menus and portraits use facePortrait() through crewPortrait() in field.js.
const faces=new Map((
  "patch coil loom spark glint zip hook rook volt relay " +
  "bastion vesper mycel leech oracle wisp brood thorn maw prism " +
  "molt nexus eclipse pip hazel bramble flint tuck willow scout " +
  "burrow oak nib maple kingnut ram sentinel architect carapace grafter " +
  "scrapper dart waykeeper flurry sleet rimeguard icicle snowcap drift hail " +
  "permafrost glaze whiteout hoarfang gantry fresnel solder ohm parallax gyre " +
  "longcoil crossbar tick puffball barnacle cuckoo lichen cordyx gulper nightcap " +
  "cleaver teasel filbert juniper bracken sumac hickory outrider tusk skiff " +
  "auger sextant tallow lancet brume cairn toll aurora hush breakwater " +
  "mechanarch matriarch kingbriar wintermere"
).split(' ').map((id,index)=>[id,index]))
const COLS=10,ROWS=10,TILE=128
export const hasFace=id=>faces.has(id)
export function crewFace(id) {
  const index=faces.get(id)
  if(index==null)return null
  const xy=(index%COLS*100/(COLS-1)).toFixed(4)+'% '+(Math.floor(index/COLS)*100/(ROWS-1)).toFixed(4)+'%'
  return `<span class="crew-portrait" aria-hidden="true" style="background-position:${xy}"></span>`
}
// A Style A face for any portrait slot, clipped to a circle like a coin.
let serial=0
export function facePortrait(id) {
  const index=faces.get(id)
  if(index==null)return null
  const clip='sa-face-'+(++serial),x=index%COLS*TILE,y=Math.floor(index/COLS)*TILE
  return `<svg class="ff-portrait style-a-face" viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="${clip}"><circle cx="50" cy="50" r="49"/></clipPath></defs><g clip-path="url(#${clip})"><svg viewBox="${x} ${y} ${TILE} ${TILE}" width="100" height="100" preserveAspectRatio="xMidYMid slice"><image href="ferry/crew-faces.webp" width="${COLS*TILE}" height="${ROWS*TILE}"/></svg></g></svg>`
}
