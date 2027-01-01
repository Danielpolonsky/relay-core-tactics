// R01 action plates, in a 72 × 90 window. Places are reusable, but each
// composition chooses its own silhouettes and gesture. Keep x >= 48 above
// y = 30 clear of subject ink so the stitched pennant can hang freely.
import { buildingArt } from './field.js'

const shape=(fill,d)=>'<path fill="'+fill+'" d="'+d+'"/>'
const line=(stroke,width,d)=>'<path fill="none" stroke="'+stroke+'" stroke-width="'+width+'" stroke-linecap="round" d="'+d+'"/>'
const spot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const pose=(x,y,s,art,r=0)=>'<g transform="translate('+x+' '+y+') rotate('+r+') scale('+s+')">'+art+'</g>'
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const ink='#162e38',deep='#283046',red='#a83a25',scarlet='#dc6335',sun='#ffbc61',light='#fff2cf',white='#eef8e9',
  sand='#e7c990',jade='#24645e',mint='#8cdac5',ice='#a8dfeb',navy='#204463',plum='#5e354e',pink='#f39479',ochre='#ad5c31'
const spark=shape(light,'M0 -10L2 -2 9 0 2 2 0 10 -2 2 -9 0 -2 -2Z')
const flicks=shape(sun,'M-4 -9L-8 -18 -5 -16ZM5 -8L10 -17 11 -13ZM9 0L21 -4 18 0Z')
const place=(sky,ridge,ground,art)=>({sky,ridge,ground,art})
const bay=place('#a4c4b6','#668f87','#1a4046',
  shape('#dde0c3','M0 20L23 14 50 17 17 18 M72 29L42 26 18 30 64 31')+
  shape('#668f87','M0 34Q8 28 21 51L34 56 46 51Q55 38 72 40V92H0Z')+
  shape('#407275','M0 51L15 60 26 58 36 67 50 60 72 55V92H0Z')+
  shape(sand,'M51 64L62 50 61 64ZM62 50L68 62 63 64ZM1 70L23 68 14 70 M41 72L68 69 61 72')+
  shape(ink,'M49 65H68L65 68H54Z'))
const harbor=place('#5a8a8a','#3a6d6e','#112f37',
  shape('#86b7a2','M0 16Q26 29 72 12V36L40 51 0 40Z')+
  shape('#407172','M0 33L8 26 9 14 12 15 13 27 20 32 21 59 45 53 63 28 72 33V92H0Z')+
  shape('#254853','M0 47L13 42 19 46 22 67 38 67 65 45 72 43V90H0Z')+
  line('#234451',1.35,'M0 12Q16 32 47 14M54 45Q68 37 72 24')+
  shape(sun,'M4 18H9L8 25H5ZM21 23H26L25 29H22ZM36 21H40V26H36ZM64 39H68V44H64Z')+
  shape('#4a746e','M0 66L47 69 72 60V82H0Z'))
const kiln=place('#e39863','#b76847','#532e31',
  shape('#ffcb82','M0 19Q24 24 45 10L26 19 54 21 0 33Z')+
  shape('#bb5740','M0 42L10 29 27 35 32 54 57 39 72 31V89H0Z')+
  shape('#743639','M0 29L8 32 9 52 21 60 20 79 54 72 62 42 72 35V90H0Z')+
  shape(sun,'M4 36L7 38 6 58 M61 72L70 47 67 63M6 75L22 77 4 76'))
const fen=place('#b490a4','#886182','#362638',
  shape('#d5b6ab','M0 12Q11 8 20 15L38 19 0 19ZM24 25L54 20 72 26Z')+
  shape('#875773','M0 21Q30 26 36 58Q44 32 72 35V90H0Z')+
  shape('#543957','M0 43Q20 56 25 77L54 72Q59 44 72 44V90H0Z')+
  line('#342e48',2,'M1 86Q19 50 7 27M72 86Q51 63 68 38')+
  shape('#f2a571','M8 46Q-4 29 2 29Q11 32 8 46M63 63Q62 51 72 47Q72 56 63 63'))
const grove=place('#efbb69','#c87644','#5a2d2b',
  shape('#e19349','M0 8Q33 3 31 15Q15 19 15 30Q31 24 34 40L72 30V90H0Z')+
  shape('#b3522f','M0 40C21 18 42 65 57 36L72 15V89H0Z')+
  shape('#763628','M0 12Q16 37 9 55Q22 49 25 40Q24 50 13 57L21 85H0ZM72 17Q58 42 66 79L53 86 72 91Z')+
  shape('#ffdb85','M20 12Q29 3 36 6Q34 13 20 12 M52 59Q58 51 59 60L54 64Z M3 30Q13 17 20 24Q17 29 3 30'))
const forest=place('#829778','#5c805e','#243c38',
  shape('#b7bd79','M0 49Q41 12 72 10V61L0 74Z')+
  shape('#497858','M0 7Q17 6 22 26Q43 20 44 54L56 52Q57 21 72 16V92H0Z')+
  shape('#244941','M0 19Q13 31 13 45L20 73 30 88H0ZM72 13Q53 25 61 77L46 88H72Z')+
  shape(sand,'M12 20Q21 8 27 14Q23 19 12 20M53 56Q51 47 45 48Q44 54 53 56'))
const alpine=place('#88b9c8','#6590aa','#203c5e',
  shape('#e9f3da','M0 42L14 16 30 39 37 28 49 42 63 22 72 32V89H0Z')+
  shape('#6a98b1','M0 49L14 16 11 39 20 34 26 60 40 41 51 53 63 22 72 36V92H0Z')+
  shape('#345f80','M0 44L13 62 32 70 52 60 72 48V90H0Z')+
  shape('#afdddf','M0 66L43 78 72 66V84H0Z'))
const aurora=place('#264c68','#436285','#142c4b',
  shape('#50989c','M0 8Q17 43 58 5L38 31 13 39 7 57Z')+
  shape('#9bd5c2','M5 10Q13 36 52 10Q30 31 11 28Z')+
  shape('#456b85','M0 42L26 60 45 56 62 37 72 40V92H0Z')+
  shape('#193950','M0 83L7 43 12 67 17 53 25 77 52 80 58 55 62 72 67 46 72 57V92Z')+
  pose(25,11,.43,spark)+spot(11,35,1.3,white)+spot(42,9,1,white))
const clock=place('#cb9569','#8d6251','#322b37',
  shape('#f1c786','M0 9L32 16 48 5 65 24H0Z')+
  shape('#9d6249','M0 64L2 32 17 30 20 43 38 55 45 44 57 44 62 36H72V89H0Z')+
  shape('#583f41','M0 50L5 42 8 17H13L13 47 26 45 26 72 47 64 56 47 62 47 63 35 69 34 72 50V91H0Z')+
  line('#835039',2,'M0 26Q21 35 34 12 M59 39Q68 35 72 29')+
  shape(sun,'M8 24H12V29H8ZM18 54H22V60H18ZM64 45H67V54H64Z'))
const bloom=place('#443d66','#695276','#222b41',
  shape('#85617e','M0 16Q23 8 38 54L63 37 72 25V91H0Z')+
  shape('#4e446b','M0 29Q17 25 18 49Q43 63 72 34V90H0Z')+
  shape('#292e4e','M0 59Q11 63 9 30Q19 35 13 68Q41 84 58 59L65 33Q69 44 66 66L72 53V92H0Z')+
  shape(pink,'M0 32Q4 14 18 25L27 36 10 31ZM49 47Q61 26 72 35V42L58 43Z')+
  shape(sun,'M0 32Q16 24 26 36L8 33ZM52 44Q63 39 72 39L69 42Z')+
  spot(32,12,1.6,sun)+spot(43,18,1,pink))
const iceport=place('#87a1b5','#46617d','#17354f',
  shape('#c6d7dc','M0 14L17 17 36 11 72 17 45 21 13 20Z')+
  shape('#577891','M0 39Q22 55 46 44L72 26V86H0Z')+
  shape('#2a465f','M0 41L9 14 18 39 14 39 16 64 55 58 59 43 72 42V86H0Z')+
  shape('#d6e2d9','M2 31L9 14 16 32 9 25ZM0 61L12 59 24 66 56 68 72 54V77H0Z')+
  shape(sun,'M7 34H12V42H7Z'))
const glade=place('#9aa27b','#437a65','#1d4144',
  shape('#b7bc89','M0 37Q22 22 37 27L54 13 72 36V72H0Z')+
  shape('#477b67','M0 18Q15 7 28 32Q41 61 72 28V90H0Z')+
  shape('#22525b','M0 16Q28 23 11 62L30 79 67 58 72 61V90H0Z')+
  shape('#f3c66b','M5 25Q14 14 19 17Q15 24 5 25 M41 17Q44 5 51 13Q49 17 41 17'))
const crewPlaces={
  harbor:[harbor,'coil loom relay architect'],
  clock:[clock,'hook fuse bastion ram'],
  bay:[bay,'glint volt sentinel'],
  fen:[fen,'mycel leech oracle grafter'],
  bloom:[bloom,'thorn maw molt carapace'],
  grove:[grove,'hazel oak flint nib kingnut'],
  forest:[forest,'tuck scrapper dart scout burrow'],
  aurora:[aurora,'sleet hail permafrost whiteout'],
  iceport:[iceport,'snowcap glaze meltwick drift'],
}
export function crewPlace(id){
  for(const [scenery,ids] of Object.values(crewPlaces))if(ids.split(' ').includes(id))return scenery
  return null
}

const swoosh=(c=light)=>shape(c,'M2 56Q6 21 44 23Q17 27 10 52L23 46 7 69 1 45Z')
const vortex=(c=mint)=>shape(c,'M4 61Q18 76 48 59Q74 46 53 34Q70 35 69 46Q66 64 27 71Q10 72 4 61M12 74Q33 84 63 62Q52 76 34 80Z')
const smash=(c=sun)=>shape(c,'M-13 -5L-21 -17 -7 -11 -5 -25 1 -13 13 -18 10 -7 24 -10 13 1 23 8 10 8 14 22 3 12 -4 22 -6 11 -20 15 -13 4 -23 1Z')+
 shape(light,'M-11 -8L-2 -4 4 -11 5 -3 13 -2 5 4 4 13 -3 6 -12 8 -7 1Z')
const bolt=shape(sun,'M27 7L46 9 31 38 52 34 16 82 27 49 11 54Z')+
 shape(light,'M34 8L43 9 26 41 45 38 22 69 32 45 19 48Z')
const cross=shape(red,'M-4 -12H4V-4H12V4H4V12H-4V4H-12V-4H-4Z')+shape(scarlet,'M-4 -12H4V-4L-4 -1Z')
const iron=(c=jade)=>shape(ink,'M-20 -16L-1 -25 20 -17Q23 12 1 26Q-21 14 -20 -16Z')+
 shape(sand,'M-18 -15L0 -22 18 -15Q20 8 0 23Q-18 10 -18 -15Z')+
 shape(c,'M-14 -12L0 -19 15 -12Q16 10 0 19Q-14 9 -14 -12Z')+
 shape(light,'M0 -18L4 -4 11 -1 3 3 0 17 -2 2 -10 -1 -2 -4Z')
const slash=(c=white)=>shape(c,'M1 79Q21 70 43 30L43 45 61 32Q46 66 1 79Z')+
 shape(light,'M4 81Q42 72 62 42Q50 72 4 81Z')
const medic=shape(ink,'M-18 -13L14 -17 18 -5 15 14 -14 14 -19 8Z')+
 shape(sand,'M-15 -10L12 -14 15 -7 12 10 -11 11Z')+
 shape(light,'M-15 -10L11 -14 6 6 -11 10Z')+pose(0,0,.72,cross)
const wrench=shape(ink,'M-4 24L-5 -6Q-19 -14 -6 -26L-3 -15 4 -14 9 -25Q18 -15 6 -6L5 23Z')+
 shape('#86afa9','M-2 22L-3 -8Q-14 -14 -7 -22L-5 -13 6 -12 9 -20Q12 -10 3 -8L3 22Z')+
 shape(light,'M-2 21L-3 -8 -9 -13 -3 -11 1 -8Z')
const core=(c=jade)=>shape(ink,'M-19 -8L-10 -18 12 -18 20 -8 14 16 4 20 -15 12Z')+
 shape(c,'M-16 -7L-8 -15 11 -15 16 -8 12 12 -11 11Z')+
 shape(sand,'M-15 -8L-8 -15H10L6 -8ZM-11 9H12L4 16Z')+
 spot(0,0,11,ink)+spot(0,0,8,c)+spot(0,0,4,light)
const wave=(c=mint)=>line(c,2,'M8 60Q-1 34 27 23M15 54Q10 33 32 30M46 36Q67 42 61 58 M50 33Q72 34 69 58')
const tower=shape(ink,'M-15 32L-7 19 -6 2 -12 -6 -7 -23 6 -25 13 -8 6 4 11 25 17 32Z')+
 shape(jade,'M-10 29L-3 7 3 7 9 28Z')+
 shape(sand,'M-9 -8L-5 -20 5 -21 10 -9 4 0 -4 1ZM-8 8L8 6 9 11 -10 12Z')+
 spot(0,-11,7,ink)+spot(0,-11,5,mint)+pose(0,-11,.6,spark)
const arm=(c=red)=>shape(ink,'M-32 11L-10 -5 0 -5 3 -13 14 -15 20 -8 18 5 10 12 -4 14 -20 24Z')+
 shape(c,'M-31 11L-12 -3 -6 12 -23 22Z')+shape(sun,'M-31 11L-12 -3 -11 2Z')+
 shape(sand,'M-10 -4L-4 -7 3 12 -4 15Z')+
 shape('#da9d6a','M-3 -5L5 -13 13 -14 18 -8 16 4 7 10 2 8Z')+
 shape(light,'M1 -6L6 -13 13 -13 16 -9ZM6 -4L17 -8 16 -4 7 -1ZM8 1L16 -2 15 1 8 5Z')
const visor=(c=jade)=>shape(ink,'M-14 1Q-14 -14 -3 -16Q11 -17 15 -5L12 9 3 13 -11 8Z')+
 shape(c,'M-13 -2Q-6 -26 13 -6L12 -3Z')+
 shape(sand,'M-13 -3Q-9 -14 1 -14L-5 -4 4 -4 9 -10 14 -5 12 -3 -9 0Z')+
 shape(mint,'M-4 2L12 -1 8 4 0 5Z')
const stride=(cloak,trim)=>shape(ink,'M-15 11L-23 23 -33 24 -28 18 -23 16 -21 9 -4 0 9 8 12 19 4 20 2 12 -11 12Z')+
 shape(cloak,'M-22 -4Q-12 -16 6 -10L12 8 -6 12 -27 9Z')+
 shape(trim,'M-27 7L-5 -6 -10 7 6 10 -8 14Z')+
 shape(cloak,'M-4 -7Q-28 -5 -38 -19Q-20 -13 -9 -16L9 -12 1 -6 -16 -4Z')+
 shape(trim,'M-38 -20Q-24 -15 -8 -16L-14 -13Z')+
 shape(ink,'M4 4L17 -4 21 0 13 6 6 8Z')
const runner=(cloak=jade,trim=mint)=>stride(cloak,trim)+pose(4,-13,.75,visor(cloak),-8)
const tail=shape(ochre,'M-14 5Q-33 11 -41 -2Q-52 -21 -34 -29Q-20 -32 -22 -16Q-28 -25 -34 -18Q-41 -7 -17 -6Z')+
 shape(scarlet,'M-39 -5Q-48 -27 -30 -28Q-24 -26 -23 -19Q-32 -27 -38 -16Q-42 -2 -19 -4L-17 1Z')+
 shape(light,'M-39 -24Q-27 -34 -23 -20L-30 -24 -28 -21Z')
const scout=tail+stride(red,light)+shape(ochre,'M-4 -11L-7 -27 2 -20 7 -25 10 -17 20 -10 17 -6 4 -5Z')+
 shape(light,'M-1 -11L8 -8 19 -10 16 -5 3 -4Z')+spot(10,-14,1.7,ink)+spot(19,-10,1.8,ink)
const owl=shape(ink,'M0 27L-9 9 -34 3 -40 -14 -19 -11 3 1 25 -16 35 -15 28 -4 35 -6 23 11 10 12Z')+
 shape(ice,'M-35 -10L-22 -7 -8 1 10 -1 31 -13 26 -5 30 -6 22 6 9 9 0 23 -6 7 -19 7Z')+
 shape(white,'M-37 -12L-6 -4 0 3 9 -5 29 -10 20 1 7 5 1 16 -10 1 -21 2Z')+
 shape(navy,'M-11 -1L-11 -20 0 -14 14 -19 10 2 1 7Z')+
 shape(white,'M-15 -22L1 -12 16 -21 11 -10 2 -6 -9 -10Z')+shape(sun,'M-4 -4L2 -9 7 -5 1 2Z')
const glide=shape(ice,'M1 69Q25 65 43 35Q41 49 30 58L60 44Q39 64 1 69M8 73L48 63 30 71Z')
const coil=line(sun,2,'M-19 -8Q-4 3 16 -8M-19 -3Q0 9 15 -3M-18 2Q-6 15 14 3')
const dart=shape(ink,'M-29 -2H6L0 -10 21 0 0 10 5 2H-29L-35 8 -32 0 -34 -7Z')+
 shape(sand,'M-28 -2H6L1 -9 19 0H-28L-34 -7Z')
const bridge=shape(light,'M4 69C15 17 43 9 65 51Q37 27 4 69Z')
const medal=(color=scarlet)=>spot(0,0,18,ink)+spot(0,-1,16,sun)+spot(0,-2,13,color)+pose(0,-2,1,spark)
const echo=(c=sun)=>shape(c,'M3 27L33 35 8 34ZM4 44L20 41 1 49ZM29 65L7 81 25 76ZM48 69L65 78 54 67Z')
const arch=(color=ice)=>line(ink,8,'M-20 21Q-26 -25 -1 -27Q27 -26 20 21')+
 line(color,4,'M-20 21Q-26 -25 -1 -27Q27 -26 20 21')+shape(color,'M-27 24L-24 16 -18 19 -12 24ZM15 23L18 12 24 13 29 23Z')
const chains=line(ink,4,'M3 66Q25 68 42 43')+line(sand,1.7,'M3 65Q25 67 42 42')
const hook=shape(ink,'M21 51L28 34 26 44Q29 54 37 44Q42 39 34 31L22 27 38 15 36 24Q54 45 45 55Q33 66 21 51Z')+
 shape(sand,'M24 51L27 44Q36 57 41 40L35 29 26 27 35 20 35 27Q51 44 42 54Q34 62 24 51Z')+
 shape(light,'M39 29Q51 35 45 46L45 37Z')
const zap=shape(sun,'M-28 12L-6 -8 -3 2 16 -12 15 -4 29 -10 10 6 12 -3 -8 12 -10 3Z')
const streak=shape(light,'M3 43L26 39 21 44ZM1 53L18 50 14 53ZM14 77L38 72 25 77Z')
const burn=shape(scarlet,'M29 80Q6 70 16 44L23 57Q16 35 31 16Q30 37 42 38L43 24Q59 38 48 55L61 45Q65 72 43 79Z')+
 shape(sun,'M27 77Q15 67 25 54L30 60 34 37 40 51 44 46Q46 63 40 70L54 59Q47 78 33 78Z')

// Each composition is staged explicitly. Diagonals run toward the target,
// with a quiet corner left for the thread and a low edge for the title.
const plates={
 cmd_swap:[bay,swoosh()+pose(37,42,.73,runner(red,sun),-13)+pose(29,64,.82,'<g transform="scale(-1 1)">'+runner(jade,mint)+'</g>',12)+vortex(light)],
 cmd_mark:[kiln,pose(38,55,1.07,iron(navy),10)+shape(ink,'M45 29L37 43 45 46 33 63 34 85 24 69 33 50 28 45Z')+
  pose(23,46,.82,dart,21)+pose(39,48,.48,smash())+shape(sand,'M58 60L66 55 60 72ZM22 66L24 78 16 75Z')],
 cmd_bolt:[aurora,pose(47,59,.87,tower)+pose(45,47,.85,smash())+bolt+pose(25,16,.72,spark)+line(white,1.8,'M8 28L17 38 8 55M42 60L30 79')],
 cmd_repair:[glade,pose(45,64,1.12,core())+pose(24,46,1.04,wrench,29)+pose(29,63,.93,arm(ochre),-13)+pose(51,43,.85,cross)+pose(34,17,.56,spark)],
 cmd_cleanse:[harbor,swoosh(mint)+pose(35,56,.95,iron())+vortex(white)+pose(31,30,1.48,spark)+pose(57,44,.58,spark)+pose(12,72,.63,spark)],
 cmd_jam:[fen,wave(sun)+pose(35,52,1,tower)+pose(16,64,.59,iron(red),-28)+pose(57,65,.58,iron(red),24)+
  pose(35,39,1.45,spark)+pose(35,42,.91,zap,7)],
 sig_brace:[harbor,pose(24,36,.94,visor())+pose(20,58,.73,iron(navy),-25)+pose(44,58,1.10,iron(red),13)+pose(59,37,.6,spark)],
 sig_link_line:[bay,bridge+pose(19,54,.77,visor())+pose(50,65,.79,visor(navy))+line(mint,4,'M13 61Q12 80 42 68Q70 55 48 48')+pose(30,67,.7,spark)],
 sig_tag:[fen,pose(54,47,.72,visor(red))+pose(27,60,.96,visor(red))+pose(36,40,.74,dart,65)+pose(22,26,.53,dart,47)+pose(42,53,.7,spark)],
 sig_scatterburst:[kiln,echo()+pose(32,55,1.27,smash())+pose(54,72,.46,smash())+pose(12,40,.48,smash())],
 sig_ricochet:[clock,pose(56,56,.71,iron(red),18)+shape(sun,'M1 17L56 45 16 80 38 47Z')+shape(light,'M2 20L51 46 22 73 42 46Z')+pose(48,46,1.2,spark)],
 sig_slipstream:[bay,streak+pose(39,55,1,runner(),-19)+vortex(white)],
 sig_grapple:[clock,chains+hook+pose(11,70,.58,arm(jade),-14)+pose(41,30,.52,spark)],
 sig_lunge:[kiln,pose(24,54,.79,runner(navy,sand),14)+pose(46,50,.98,dart,-36)+slash()],
 sig_siphon:[harbor,pose(17,64,.72,core())+pose(52,46,.7,core(plum))+pose(32,56,.72,zap,-14)+vortex()],
 sig_patch_up:[bay,pose(46,61,.99,visor())+pose(27,43,1.07,medic,-15)+pose(19,69,.76,arm(jade),-29)+pose(26,16,.74,spark)],
 sig_intercept:[bay,pose(36,55,1.05,iron(navy),-24)+pose(14,33,.85,dart,40)+pose(28,45,.65,smash())],
 sig_reel_in:[harbor,pose(50,52,.8,visor(red))+chains+pose(4,12,.87,hook,-9)+pose(21,69,.68,arm(),-15)],
 sig_pulse:[glade,wave()+pose(34,51,1.22,core())+pose(35,50,1.22,spark)+vortex(sun)],
 sig_primer:[clock,pose(26,49,.89,arm(red),-14)+pose(46,56,1.05,core(red))+pose(31,32,.78,flicks)+pose(45,40,1,spark)],
 sig_consume_signal:[fen,wave(pink)+pose(34,65,.95,visor(navy))+pose(34,45,.81,zap,13)+pose(31,25,.85,spark)],
 sig_snatch:[kiln,pose(47,48,.86,medal())+pose(30,60,1.06,arm(jade),-17)+streak],
 sig_repulsor:[glade,pose(56,48,.6,runner(red,sand),26)+pose(23,58,1,core(),24)+pose(39,56,.78,smash(mint))+line(mint,2,'M39 27Q57 49 46 72')],
 sig_backstep:[bay,pose(25,61,.67,iron(red),-21)+pose(50,51,.75,runner(),12)+swoosh()],
 sig_volt_capacitor:[harbor,pose(33,55,.98,tower)+pose(33,57,1,coil)+pose(26,30,.55,flicks)+pose(36,41,.86,spark)],
 sig_volt_arc:[clock,pose(14,58,.73,tower)+pose(55,66,.62,tower)+pose(31,47,1,zap,12)+pose(16,35,.78,spark)],
 sig_relay_orders:[bay,pose(46,57,.94,medic,14)+pathNote()+pose(26,65,.86,arm(jade),-3)],
 sig_relay_gate:[aurora,pose(32,56,1.04,arch())+pose(38,60,.77,runner(),-17)+vortex()],
 sig_bastion_battery:[clock,pose(38,61,1.14,visor())+pose(18,41,.97,wrench,-24)+pose(40,35,1,cross)],
 sig_bastion_siege:[harbor,pose(21,46,.82,iron(navy),-11)+pose(49,59,.94,iron(),8)+pose(35,49,.7,zap)],
 fac_overcharge:[clock,pose(36,55,.87,tower)+pose(26,55,.81,coil)+pose(7,10,.83,bolt)+pose(34,50,1,spark)],
 fac_discharge:[aurora,pose(13,53,.55,core())+pose(55,62,.62,core())+pose(32,54,1,zap)+pose(24,30,.88,flicks)+pose(34,53,.86,spark)],
 fac_grid:[bay,pose(20,40,.72,iron())+pose(51,51,.65,iron(navy))+pose(32,66,.78,iron())+vortex()],
 fac_vent:[kiln,burn+pose(34,60,1.08,core(ochre))+pose(34,69,.85,coil)],
 fac_reboot:[harbor,pose(35,52,1,core(navy))+swoosh()+vortex(mint)+pose(31,32,.77,spark)],
 fac_rail:[aurora,pose(31,56,1.18,dart,-20)+streak+pose(56,49,.62,smash(mint))],
 sig_architect_siege:[clock,pose(24,64,.64,core(navy))+pose(32,52,.87,arm(navy),-20)+pose(52,52,.79,smash())],
}
function pathNote(){
 return shape(light,'M11 30L41 23 51 53 23 62Z')+line(ochre,2,'M19 34L34 30M21 40L39 35M24 46L34 43')+spot(41,49,5,red)
}

const acorn=shape(ink,'M-13 -4Q-12 11 0 17Q16 9 13 -5L4 -12 3 -18 -1 -18 -3 -12Z')+
 shape(ochre,'M-11 -5Q-11 10 0 14Q12 6 11 -4Z')+shape(sun,'M-8 -5Q-8 8 0 12Q8 6 7 -4Z')+
 shape(red,'M-14 -2Q-12 -18 5 -12Q13 -10 15 -2Z')+shape(sand,'M-12 -5Q-6 -14 7 -11L-3 -9Z')+line(jade,2,'M1 -12L4 -18')
const leaf=shape('#4b7350','M-17 7Q-11 -14 18 -10Q10 9 -17 7Z')+shape('#acce6e','M-15 5Q-8 -8 14 -9Z')

const nuts=pose(18,58,.87,acorn,-21)+pose(41,53,1,acorn,26)+pose(33,72,.71,acorn,-8)
const branches=shape('#6a382f','M0 84Q21 57 16 14L23 29 34 22 24 40 24 56 44 43 55 34 47 50 29 61 22 83Z')+
 pose(23,24,.77,leaf)+pose(45,47,.78,leaf)+pose(14,44,.68,leaf,56)
const briars=shape(jade,'M0 78L8 64 2 53 14 58 22 39 27 16 30 40 42 35 29 53 28 79 45 63 52 42 57 58 69 54 54 73 37 83Z')+
 shape('#85a65c','M4 75L25 44 12 70 19 69ZM28 80L49 66 57 60 45 76Z')
const dust=repeat(11,i=>spot(8+i*5,33+(i*13%31),1+(i%3)*.63,i%3===0?light:sun))
const crown=shape(sun,'M-20 -11L-8 -3 0 -19 10 -4 21 -13 15 12 -15 12Z')+shape(red,'M-16 -3L-3 3 15 -4 13 8 -13 8Z')+pose(0,3,.77,spark)
const waves=shape(sun,'M0 74Q8 55 14 55L10 62Q31 34 58 42Q40 45 23 67L27 63 19 79Z')
const hut=shape(ink,'M-19 21L-15 -5 -24 -3Q-15 -22 0 -20Q14 -22 24 -4L16 -6 21 21Z')+
 shape(ochre,'M-14 18L-13 -7 14 -7 14 18Z')+shape(red,'M-20 -5Q-4 -32 20 -6L12 -4 1 -8 -8 -4Z')+
 shape(sun,'M-14 -13Q1 -27 18 -8L0 -16ZM-9 18Q-12 0 1 0Q10 2 8 18Z')+spot(0,10,3,ochre)
const sling=line(ink,6,'M-18 -10L-1 2 12 -15M-1 2L1 21')+line(ochre,3,'M-18 -10L-1 2 12 -15M-1 2L1 21')+
 line(light,1.6,'M-18 -10L-28 4 12 -15')
const double=(a,b)=>pose(20,53,.78,a,-13)+pose(48,62,.78,b,18)
const across=(a,b)=>pose(21,37,.72,a,-17)+pose(49,61,.91,b,15)
const dive=pose(37,50,.85,scout,-14)
Object.assign(plates,{
 sig_pip_pocket:[kiln,pose(37,62,.71,scout,-23)+waves+dust],
 sig_hazel_harvest:[grove,branches+pose(49,57,1.21,acorn,24)+pose(19,68,.7,acorn,-33)],
 sig_hazel_feast:[forest,pose(31,45,1.11,leaf)+nuts+pose(19,31,.62,spark)],
 sig_bramble_wall:[grove,briars+pose(30,61,.94,iron('#4b7350'),12)],
 sig_bramble_stampede:[forest,pose(27,34,.56,scout,8)+pose(48,59,.87,scout,-10)+streak],
 sig_flint_slingshot:[bay,pose(33,61,1.1,sling,-11)+pose(53,38,.59,acorn,40)+streak],
 sig_flint_bomb:[kiln,pose(39,56,1.3,acorn,-19)+pose(29,29,.69,smash())+echo(sun)],
 sig_tuck_rob:[forest,pose(29,36,.86,medal())+pose(45,57,.84,scout,-13)+vortex(sun)],
 sig_tuck_ransom:[grove,pathNote()+pose(50,60,.84,medal())+pose(22,71,.65,arm('#4b7350'))],
 sig_willow_trail:[glade,branches+shape(sand,'M2 84Q48 72 39 53Q52 59 47 66L63 61 28 86Z')+pose(44,50,.86,leaf,-25)+pose(48,58,.55,spark)],
 sig_willow_rally:[grove,pose(32,42,.89,crown)+pose(26,67,.52,scout)+pose(54,61,.61,scout,-5)],
 sig_scout_signal:[clock,pose(31,65,.69,tower)+pose(46,42,.68,leaf)+pose(23,27,.84,flicks)],
 sig_scout_ambush:[forest,dive+pose(18,70,.84,leaf)+pose(58,73,.68,leaf,33)+pose(58,49,.48,dart)],
 sig_burrow_tunnel:[grove,pose(33,64,.92,arch(ochre))+pose(37,45,.71,scout,-22)+vortex(sand)],
 sig_burrow_trap:[glade,pose(28,51,.88,visor())+briars+pose(18,42,.63,leaf,-14)],
 sig_oak_shelter:[forest,branches+pose(36,52,1.72,leaf,9)+pose(38,65,.57,scout)],
 sig_oak_ram:[grove,pose(30,50,1.02,arm(ochre),-10)+pose(52,52,.77,smash())+streak],
 sig_nib_cache:[clock,pose(36,54,1.17,hut)+double(acorn,acorn)],
 sig_nib_volley:[glade,echo()+pose(13,64,.72,acorn)+pose(32,48,.84,acorn,16)+pose(51,39,.5,acorn,24)],
 sig_maple_trade:[grove,swoosh()+across(acorn,medal(jade))+vortex(sun)],
 sig_maple_pantry:[forest,pose(30,37,1.19,leaf,24)+pose(17,66,.81,acorn)+pose(47,58,.89,medic,-17)],
 sig_kingnut_decree:[clock,pathNote()+pose(33,34,.71,crown,-14)+pose(52,66,.54,acorn)],
 sig_kingnut_crown:[kiln,pose(32,47,1.03,crown)+double(acorn,acorn)+streak],
 fac_forage:[forest,pose(20,42,.91,leaf)+pose(37,39,.77,acorn,-25)+pose(37,60,.97,arm('#4b7350'),-12)],
 fac_barrage:[kiln,bridge+pose(32,39,.7,acorn,15)+double(acorn,acorn)+dust],
 fac_picnic:[glade,pose(30,40,1.04,leaf,14)+pose(31,54,.78,scout)+pose(48,69,.72,acorn)],
 fac_pincer:[kiln,pose(33,38,.68,scout,18)+pose(35,65,.72,'<g transform="scale(-1 1)">'+scout+'</g>',9)+pose(33,53,.51,smash())],
 fac_rally:[bay,dive+vortex(mint)+pose(21,28,.64,spark)],
 fac_cache:[forest,nuts+pose(24,44,.8,iron('#4b7350'),-22)+pose(48,41,.58,spark)],
 sig_waykeeper_decoy:[grove,pose(23,44,.9,hut,-14)+pose(50,65,.69,scout,-19)+streak]
})

const berry=(c=pink)=>shape(ink,'M0 23Q-24 8 -11 -13L-3 -17 0 -23 10 -14Q22 5 0 23Z')+
 shape(plum,'M0 20Q-21 1 -5 -14L-3 2 2 -17 7 -12Q16 4 0 20Z')+
 shape(c,'M0 17Q-8 1 1 -10Q9 -2 0 17Z')+pose(0,1,.65,spark)
const seedDust=repeat(9,i=>spot(5+i*7,31+(i*9%47),i%4===0?2.5:1.5,i%2?sun:pink))
const tendril=(c=mint)=>shape(c,'M3 80Q46 69 23 45Q4 17 40 19Q19 26 31 41Q61 69 3 80M28 78Q66 74 58 50L48 44Q73 47 65 68L51 81Z')
const eye=shape(ink,'M-28 -2Q-5 -31 28 0Q0 31 -28 -2Z')+
 shape(pink,'M-24 -3Q0 -22 23 0Q1 22 -24 -3Z')+spot(0,0,10,sun)+shape(ink,'M0 -9L4 0 0 10 -4 0Z')
const flower=repeat(5,i=>pose(0,0,1,shape(i%2?red:plum,'M0 2Q-14 -5 -10 -23Q4 -27 5 -4Z')+
 shape(i%2?pink:scarlet,'M-11 -24Q0 -14 0 -3Q-11 -6 -11 -24Z'),72*i))+spot(0,0,8,ink)+spot(0,0,4,sun)
const fang=shape(white,'M-14 -17L-3 -13 -7 4 -12 -8ZM14 -15L4 -12 9 5 11 -7ZM-1 -14H4L0 -5Z')
const maw=spot(0,0,21,ink)+fang+pose(0,0,.87,fang,180)+shape(red,'M-19 0L-11 5 1 3 13 9 -8 9Z')
const web=repeat(6,i=>pose(0,0,1,line(mint,1.6,'M0 0L0 -26M0 -15Q4 -5 13 -7'),i*60))
const prism=shape(navy,'M-17 6L-11 -11 2 -26 15 -5 17 8 3 21Z')+
 shape('#76b4c3','M-12 -11L2 -26 -1 11 -17 6Z')+
 shape(ice,'M3 -25L15 -7 -2 10Z')+shape(white,'M-13 -11L1 -24 -6 -10 -14 3Z')
const nimbus=shape('#e78870','M0 74Q2 52 15 62Q26 30 42 53Q66 42 72 70L42 81 26 78Z')+
 shape(plum,'M4 78Q10 56 22 65Q32 44 45 62Q63 52 68 75L47 82 14 82Z')
Object.assign(plates,{
 sig_vesper_seed:[bloom,pose(25,43,.84,berry(),-33)+pose(42,53,.98,dart,31)+seedDust],
 sig_vesper_bloom:[fen,pose(34,51,1.05,flower)+seedDust+vortex(pink)],
 sig_mycel_web:[bloom,pose(34,52,1.08,web)+pose(34,52,.68,berry())],
 sig_mycel_grow:[glade,tendril()+pose(29,47,.76,flower)+pose(50,69,.46,flower)],
 sig_leech_drain:[fen,pose(52,61,.84,visor(red))+tendril(pink)+pose(19,46,.68,maw,15)],
 sig_leech_harvest:[bloom,pose(20,39,.64,berry())+pose(36,61,1,arm(plum),-8)+seedDust],
 sig_oracle_vision:[fen,pose(34,50,1.13,eye,-8)+pose(19,22,.58,spark)+vortex(mint)],
 sig_oracle_doom:[bloom,pose(36,58,.95,smash(pink))+pose(31,34,.75,eye)+echo(pink)],
 sig_wisp_rift:[aurora,pose(32,57,1,arch(pink))+pose(32,49,.85,berry(mint),-15)+vortex(pink)],
 sig_wisp_veil:[fen,pose(42,57,.86,visor())+swoosh()+pose(20,45,.74,berry(mint),21)+vortex(mint)],
 sig_brood_pool:[bloom,nimbus+double(berry(),berry(mint))+vortex(pink)],
 sig_brood_chorus:[fen,wave(pink)+pose(20,61,.61,berry(mint))+pose(47,57,.76,berry())+pose(33,36,.72,spark)],
 sig_thorn_snare:[glade,pose(34,57,1.16,visor(red))+tendril()+pose(29,28,.63,leaf)],
 sig_thorn_barb:[forest,briars+pose(34,52,1.12,dart,-39)+streak],
 sig_maw_bite:[kiln,echo()+pose(35,54,1.24,maw,-18)],
 sig_maw_tug:[fen,pose(42,53,1.04,maw,16)+tendril(pink)],
 sig_prism_ray:[bloom,pose(22,56,.82,prism,-11)+shape(pink,'M21 52L44 16 39 38 69 34 39 49 64 56Z')+pose(28,51,.93,spark)],
 sig_prism_shell:[aurora,pose(36,56,1.1,iron(plum))+pose(34,52,.78,prism)+seedDust],
 sig_molt_shed:[glade,pose(22,59,.77,iron(plum),-22)+pose(42,51,.89,berry(mint),20)+vortex()],
 sig_molt_adapt:[fen,pose(32,34,.79,eye)+pose(37,61,.86,iron(plum),12)+seedDust],
 sig_nexus_fold:[bloom,pose(31,50,.97,web)+pose(37,54,.81,flower)+vortex(pink)],
 sig_nexus_awakening:[glade,tendril()+pose(34,51,.91,eye)+seedDust],
 sig_eclipse_nova:[bloom,pose(32,49,1.23,smash(pink))+spot(32,48,13,ink)+spot(36,42,8,sun)+seedDust],
 sig_eclipse_dark:[fen,spot(31,39,17,ink)+pose(38,60,.86,flower)+pose(16,40,.62,spark)],
 fac_seed:[glade,pose(37,61,.84,visor(plum))+pose(26,37,.91,berry(),-25)+seedDust],
 fac_bloom:[forest,pose(32,54,.97,flower)+swoosh(mint)+pose(40,51,.86,spark)],
 fac_rupture:[kiln,pose(40,56,.99,visor(plum))+pose(27,39,.95,smash(pink))+seedDust],
 fac_tendrils:[bloom,tendril(pink)+pose(24,59,.72,web)+pose(36,41,.57,flower)],
 fac_exchange:[fen,swoosh(mint)+across(berry(),berry(mint))+vortex()],
 fac_miasma:[bloom,pose(32,39,.85,eye)+nimbus+seedDust],
 sig_grafter_husk:[glade,pose(42,57,1,iron(plum),13)+pose(27,34,.65,berry())+tendril(pink)]
})

const snow=repeat(10,i=>spot(3+i*7,33+(i*11%45),i%3===0?2.2:1.1,white))
const iceFan=pose(14,62,.73,prism,-24)+pose(54,62,.77,prism,21)+pose(34,49,1.08,prism,-6)
const flake=repeat(6,i=>pose(0,0,1,shape(white,'M-1 0L-2 -10 -9 -17 -2 -14 0 -24 2 -14 9 -17 2 -10 1 0Z'),i*60))
const drift=shape(white,'M0 64Q4 45 19 54Q31 38 57 55Q66 51 72 58V79H0Z')+
 shape(ice,'M0 70Q21 51 43 59Q32 59 29 65L54 64 72 58V82H0Z')
const snowball=spot(0,0,18,navy)+spot(-1,-2,17,ice)+spot(-5,-6,11,white)+pose(6,4,.67,spark)
const cape=shape(navy,'M-18 20Q-29 2 -13 -17Q0 -23 14 -8L22 23Z')+
 shape(red,'M-15 14L-9 -15 0 -13 12 -7 19 20 -6 8Z')+shape(sun,'M-10 -6L6 2 14 2 14 6 5 6 -12 -2Z')
const lantern=shape(ink,'M-14 -11L-6 -17 -4 -21 3 -22 6 -18 14 -10 10 13 0 20 -11 12Z')+
 shape(ochre,'M-10 -11H11L9 10 0 17 -9 12Z')+shape(sun,'M-7 -9H8L6 8 0 12 -7 9Z')+pose(0,1,.92,spark)
const feather=shape(white,'M8 76Q8 31 41 21L37 31 52 31Q49 48 35 51L41 53 14 66Z')+shape(ice,'M8 76L43 37 32 55 18 63Z')
Object.assign(plates,{
 sig_flurry_pounce:[alpine,pose(36,50,.86,owl,6)+glide+snow],
 sig_flurry_snowball:[iceport,pose(42,53,1.24,snowball)+echo(white)+streak],
 sig_sleet_feather:[aurora,feather+vortex(ice)+pose(31,42,.84,spark)],
 sig_sleet_read:[alpine,pose(31,41,.79,eye)+pose(37,60,.86,flake)+snow],
 sig_rimeguard_shell:[aurora,pose(33,55,1.03,iron(navy),-4)+pose(33,50,.62,flake)+snow],
 sig_rimeguard_shelter:[iceport,pose(32,59,1,arch())+pose(36,60,.65,owl)+snow],
 sig_icicle_pierce:[alpine,pose(37,51,.97,prism,39)+slash(white)+pose(14,68,.63,spark)],
 sig_icicle_cut:[aurora,slash(ice)+pose(47,54,.83,dart,34)+echo(ice)],
 sig_snowcap_cocoa:[iceport,shape(ink,'M10 37L51 38 45 76 17 73Z')+
   line(red,6,'M49 42Q74 35 61 59L45 65')+shape(red,'M13 40L49 41 43 71 21 69Z')+pose(31,55,.58,flake)+
   line(white,2.4,'M23 31Q14 24 24 15M35 32Q47 22 33 12')],
 sig_snowcap_blanket:[alpine,pose(33,58,1.19,cape)+pose(32,39,.57,owl)+snow],
 sig_drift_skate:[iceport,pose(34,54,.83,runner(navy,white),-18)+glide+streak],
 sig_drift_froststep:[aurora,pose(26,39,.61,prism,-32)+pose(48,55,.8,prism,28)+glide],
 sig_hail_storm:[aurora,across(snowball,snowball)+pose(61,42,.41,snowball)+snow],
 sig_hail_hailstone:[kiln,pose(28,41,.93,snowball)+pose(45,60,.93,smash(ice))+streak],
 sig_permafrost_fist:[alpine,pose(28,53,1.07,arm(navy),-19)+pose(50,55,.94,flake)+snow],
 sig_permafrost_avalanche:[iceport,drift+pose(16,40,.78,snowball)+pose(45,59,1.17,snowball)+snow],
 sig_glaze_polish:[iceport,pose(29,53,1.08,iron(jade),-9)+pose(45,39,1.2,spark)+vortex(white)],
 sig_glaze_compress:[alpine,pose(28,48,.93,snowball)+pose(47,63,.78,medic,27)+snow],
 sig_whiteout_deepfreeze:[aurora,iceFan+snow],
 sig_whiteout_veil:[glade,pose(37,56,.87,owl,-8)+vortex(white)+snow],
 sig_hoarfang_fang:[iceport,pose(33,48,1.01,maw,8)+slash(ice)],
 sig_hoarfang_howl:[aurora,wave(white)+pose(32,54,1,maw,-15)+snow],
 sig_meltwick_trail:[iceport,pose(21,41,.85,lantern)+pose(49,63,.86,lantern)+vortex(sun)],
 sig_meltwick_glow:[aurora,pose(34,51,1.43,lantern,11)+snow],
 fac_rime_frostbite:[iceport,pose(40,54,.94,visor(red))+pose(21,38,.82,flake)+vortex(ice)],
 fac_rime_flashfreeze:[alpine,pose(27,46,.98,smash(ice))+pose(43,57,.91,prism)+snow],
 fac_rime_icebolt:[aurora,pose(19,56,.66,prism,-36)+pose(38,51,1.03,dart,-25)+streak],
 fac_rime_shatter:[iceport,iceFan+pose(32,53,1.07,smash(white))],
 fac_rime_snowdrift:[alpine,pose(30,46,.82,flake)+drift+snow],
 fac_rime_shelter:[aurora,pose(32,53,1.28,hut)+pose(46,60,.58,lantern)+snow],
 fac_rime_slide:[alpine,pose(35,52,.71,owl,-18)+vortex(white)+glide],
 fac_rime_whiteout:[aurora,pose(30,44,1,flake)+vortex(white)+snow]
})
const buildingPlaces={relay_pylon:bay,charge_generator:clock,arc_turret:harbor,phase_gate:aurora,
  spore_organ:fen,mycel_root:bloom,tunnel_entrance:forest,acorn_cache:grove,
  signal_press:clock,fang_bloom:bloom,tendril_pit:fen,shell_nursery:glade,
  nut_granary:grove,quill_ballista:kiln,briar_fence:forest,
  rime_spire:alpine,shard_mortar:iceport,hearth_lodge:aurora,snow_bastion:alpine,weather_station:iceport}
export function orderPlate(card){
  const building=card.effect?.buildingId
  if(building&&Object.hasOwn(buildingPlaces,building)){
    return [buildingPlaces[building],pose(5,26,1,buildingArt(building,'S',61))]
  }
  return Object.hasOwn(plates,card.id)?plates[card.id]:null
}
