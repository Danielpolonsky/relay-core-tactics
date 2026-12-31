import {themeProgress} from './progression.js'
import {mark, crossing, emblem, dockFace, moreButton, rally} from './harbor.js'
import {dressLanternHome} from './lantern-home.js'
import {billKing} from './bill-king.js'
const RELEASE_VERSION='0.15.7'
const factions={
  robots:['The Circuit','Mechanarch','mechanarch','Power the line'],
  aliens:['The Bloom','Matriarch','matriarch','Sow the spores'],
  squirrels:['The Bramblefolk','King Briar','kingbriar','Strike together'],
  frost:['The Rimebound','Wintermere','wintermere','Freeze & shatter']
}
const ticket=`<svg aria-hidden="true" class="quay-ticket" viewBox="0 0 118 48" preserveAspectRatio="none">
 <path d="M1 4L8 1H110L117 4 114 38 106 44 58 47 10 44 4 38Z" fill="#14242e"/>
 <path d="M1 3L8 1H110L117 3 114 35 106 41 58 44 10 41 4 35Z" fill="var(--ticket)" stroke="#c49661" stroke-width="1.25"/>
 <path d="M5 5L110 3 113 7 90 6 8 7 7 16ZM7 32L15 38 47 40 16 40ZM70 40L104 37 111 30 109 36 104 40Z" fill="#eab276" opacity=".45"/>
 <path d="M1 3L12 1 2 10ZM117 3L106 1 116 10ZM52 43L59 40 66 43 59 46Z" fill="#ecc084"/>
 </svg>`
const welcomeHelp='Learn to move, attack and win in four training battles.'
const billLantern=side=>`<svg class="bill-lantern bill-lantern-${side}" aria-hidden="true" focusable="false" viewBox="0 0 40 62">
 <defs><radialGradient id="bill-glow-${side}"><stop stop-color="#ffc367" stop-opacity=".55"/><stop offset=".35" stop-color="#ff9d45" stop-opacity=".2"/><stop offset="1" stop-color="#ff9d45" stop-opacity="0"/></radialGradient>
 <radialGradient id="bill-lamp-${side}" gradientUnits="userSpaceOnUse" cx="0" cy="14" r="17"><stop stop-color="#fff6cf"/><stop offset=".55" stop-color="#ffd07a"/><stop offset="1" stop-color="#e58a3c"/></radialGradient></defs>
 <circle cx="20" cy="34" r="59" fill="url(#bill-glow-${side})"/><g transform="translate(20 20) scale(.95)" fill="none"><path d="M0-8V-1" stroke="#3b2430" stroke-width="1.8"/><path d="M-7-2H7L9 3H-9Z" fill="#8c3a28"/><path d="M-9 3H9Q15 14 9 26H-9Q-15 14-9 3Z" fill="url(#bill-lamp-${side})"/><path d="M-3.4 3Q-6 14-3.4 26M3.4 3Q6 14 3.4 26M-12 10H12M-12 19H12" stroke="#b8622d" stroke-width=".9" opacity=".75"/><path d="M-9 26H9L6.5 30H-6.5Z" fill="#8c3a28"/><path d="M0 30V39M-2 33V38M2 33V38" stroke="#d9843f" stroke-width="1.4"/></g></svg>`
// Playbill lettering is drawn from Newsreader outlines. The words themselves
// live in the heading, so nothing here is announced or focusable.
const billLetters=`<svg class="bill-letters" aria-hidden="true" focusable="false" viewBox="56 62 278 170"><defs><path id="bill-battle" d="M69.5 164.5L70.5 163.5L71.5 162.5L72.4 161.6L73.4 160.6L76.7 159.8L80 159.1L83.3 158.4L86.6 157.8Q91.5 156.8 94.5 157.7Q97.5 158.6 98.9 160.9Q100.3 163.2 100.3 166.6Q100.3 171.7 97.1 175.1Q93.8 178.3 88.7 179.4L88.8 179.3L89 179.1L89.2 179L89.3 178.8Q95.8 178.7 99.3 181.8Q102.9 184.9 102.9 191.3Q102.9 195.4 101 198.5Q99.2 201.6 95.4 203.4Q91.5 205 85.4 205L82.4 205L79.4 205L76.4 205L73.4 205L72.5 204.2L71.6 203.5L70.7 202.7L69.8 201.9L72.7 201.9L75.6 201.9L78.5 201.8L81.4 201.8Q84.2 201.7 86.2 200.6Q88.2 199.5 89.2 197.2Q90.3 194.8 90.3 191.2Q90.3 188.2 89.5 185.9Q88.6 183.8 86.8 182.6Q85 181.5 82.2 181.8L79.1 182.1L76 182.5L72.9 182.8L69.8 183.2L69.7 182.4L69.7 181.7L69.6 180.9L69.5 180.2L72.8 179.7L76 179.3L79.3 178.9L82.5 178.5Q85 178.2 86.4 175.9Q87.9 173.5 87.9 169.2Q87.9 166.7 87.1 164.9Q86.4 163.2 84.7 162.5Q83.1 161.7 80.4 162.3L77.7 162.8L74.9 163.3L72.2 163.9L69.5 164.5ZM60.5 205L60.5 204.7L60.5 204.4L60.5 204.2L60.5 203.9L61.6 203.5L62.7 203.1L63.8 202.6L64.9 202.2L64.9 193L64.9 183.8L64.9 174.5L64.9 165.3L63.8 165.2L62.7 165L61.6 164.9L60.5 164.7L60.5 164.4L60.5 164.2L60.5 163.9L60.5 163.6L65.3 162.4L70 161.3L74.7 160.3L79.4 159.2L79.4 170.7L79.4 182.1L79.4 193.6L79.4 205L74.7 205L70 205L65.3 205L60.5 205ZM113 189L113 188.2L113 187.4L113 186.6L113 185.8L118 185.5L123 185.2L128.1 185L133.1 184.8L133.1 185.7L133.1 186.5L133.1 187.4L133.1 188.2L128.1 188.4L123 188.6L118 188.8L113 189ZM147.8 201.4L148.9 201.9L150 202.4L151.2 203L152.3 203.5L152.3 203.9L152.3 204.2L152.3 204.6L152.3 205L146.1 205L139.9 205L133.7 205L127.6 205L127.6 204.6L127.6 204.3L127.6 203.9L127.6 203.6L128.7 203.1L129.9 202.6L131.1 202.1L132.3 201.6L129.1 191.8L126 182.1L122.8 172.6L119.6 163.3L120.2 162.8L120.8 162.2L121.4 161.7L122 161.2L119.1 171.7L116.2 181.9L113.3 192.1L110.5 202L111.7 202.4L112.9 202.8L114.2 203.3L115.4 203.7L115.4 204L115.4 204.3L115.4 204.7L115.4 205L112.4 205L109.3 205L106.3 205L103.2 205L103.2 204.7L103.2 204.4L103.2 204.1L103.2 203.7L104.3 203.3L105.4 202.8L106.5 202.4L107.6 201.9L111.3 189.8L115 177.4L118.6 164.7L122.3 151.8L124.5 151.5L126.8 151.2L129 151L131.3 150.7L135.4 163.1L139.5 175.6L143.7 188.4L147.8 201.4ZM161.7 149.6L165.3 149.4L168.9 149.3L172.6 149.1L176.2 149L176.2 162.1L176.2 175.1L176.2 188.2L176.2 201.2L177.3 201.8L178.4 202.3L179.4 202.9L180.5 203.5L180.5 203.8L180.5 204.2L180.5 204.6L180.5 205L174.7 205L168.9 205L163.1 205L157.3 205L157.3 204.6L157.3 204.2L157.3 203.9L157.3 203.5L158.4 202.9L159.5 202.4L160.6 201.8L161.7 201.3L161.7 188.3L161.7 175.4L161.7 162.5L161.7 149.6ZM186.5 151.2L177.7 151.4L168.9 151.7L160.2 152.1L151.4 152.7L152.3 152.2L153.3 151.8L154.2 151.4L155.2 150.9L153.4 155.6L151.5 160.2L149.7 164.8L147.9 169.3L147.6 169.3L147.4 169.2L147.1 169.2L146.8 169.1L147.3 163.3L147.8 157.5L148.3 151.6L148.8 145.8L148.9 145.7L149.1 145.7L149.2 145.7L149.3 145.7L151.1 146.7L152.8 147.7L154.5 148.7L156.3 149.7L155.2 149.4L154.2 149.2L153.1 148.9L152 148.7L160.5 148.1L168.9 147.7L177.4 147.4L185.8 147.2L184.8 147.5L183.7 147.9L182.7 148.2L181.6 148.5L183.4 147.4L185.1 146.2L186.8 145L188.6 143.8L188.7 143.8L188.8 143.8L189 143.8L189.1 143.8L189.6 149.8L190.1 155.8L190.6 161.8L191.1 167.8L190.8 167.9L190.5 168L190.3 168.1L190 168.1L188.2 163.5L186.3 158.9L184.5 154.3L182.7 149.7L183.6 150.1L184.6 150.5L185.6 150.8L186.5 151.2ZM209 149L212.6 149.1L216.2 149.2L219.8 149.4L223.4 149.6L223.4 162.5L223.4 175.4L223.4 188.3L223.4 201.2L224.5 201.8L225.6 202.4L226.7 202.9L227.8 203.5L227.8 203.9L227.8 204.2L227.8 204.6L227.8 205L222 205L216.2 205L210.4 205L204.6 205L204.6 204.6L204.6 204.2L204.6 203.8L204.6 203.5L205.7 202.9L206.8 202.3L207.9 201.8L209 201.2L209 188.2L209 175.1L209 162L209 149ZM233.8 152.6L225 152.1L216.2 151.7L207.4 151.4L198.6 151.2L199.6 150.8L200.5 150.5L201.5 150.1L202.5 149.7L200.6 154.3L198.8 158.9L197 163.5L195.1 168.1L194.9 168.1L194.6 168L194.3 167.9L194.1 167.8L194.6 161.8L195.1 155.8L195.5 149.8L196 143.8L196.2 143.8L196.3 143.8L196.4 143.8L196.6 143.8L198.3 145L200.1 146.2L201.8 147.3L203.5 148.5L202.5 148.2L201.4 147.8L200.3 147.5L199.3 147.2L207.8 147.3L216.2 147.6L224.7 148.1L233.1 148.6L232.1 148.9L231 149.1L229.9 149.4L228.9 149.6L230.6 148.6L232.3 147.6L234.1 146.6L235.8 145.6L235.9 145.6L236.1 145.7L236.2 145.7L236.4 145.7L236.9 151.5L237.3 157.4L237.8 163.2L238.3 169.1L238.1 169.1L237.8 169.2L237.5 169.2L237.3 169.3L235.4 164.7L233.6 160.1L231.8 155.5L229.9 150.9L230.9 151.3L231.9 151.7L232.8 152.2L233.8 152.6ZM277.5 208L277.3 208L277.1 208L276.9 208L276.7 208L275.6 207.2L274.4 206.5L273.3 205.8L272.1 205L267.4 205L262.6 205L257.7 205L252.9 205L252.9 204.1L252.9 203.1L252.9 202.1L252.9 201.2L258.6 201.2L264.3 201.3L269.9 201.3L275.6 201.4L274.4 201.8L273.2 202.2L272.1 202.6L270.9 203L273.2 199L275.4 195L277.7 191L280 187.1L280.3 187.3L280.6 187.4L280.9 187.5L281.2 187.6L280.3 192.7L279.4 197.7L278.5 202.8L277.5 208ZM260.5 154.6L260.5 167.2L260.5 179.8L260.5 192.4L260.5 205L255.9 205L251.2 205L246.6 205L242 205L242 204.6L242 204.3L242 203.9L242 203.5L243 203.1L244 202.6L245 202.1L246 201.7L246 189.5L246 177.4L246 165.2L246 153.1L245 152.5L244 152L243 151.4L242 150.9L242 150.5L242 150.1L242 149.8L242 149.4L247.6 149.9L253.3 150.5L258.9 151.2L264.6 151.9L264.6 152.3L264.6 152.7L264.6 153L264.6 153.4L263.6 153.7L262.6 154L261.5 154.3L260.5 154.6ZM314.2 171.8L313.9 174.3L313.5 176.8L313.1 179.3L312.7 181.8L313.1 184.4L313.5 187L313.9 189.6L314.2 192.2L314 192.2L313.8 192.2L313.6 192.2L313.3 192.2L312.4 190L311.4 187.8L310.4 185.6L309.4 183.3L307.1 182.9L304.8 182.5L302.5 182.1L300.3 181.7L300.3 181L300.3 180.4L300.3 179.8L300.3 179.2L302.5 179.2L304.8 179.3L307.1 179.3L309.4 179.4L310.4 177.4L311.4 175.5L312.4 173.5L313.3 171.6L313.6 171.6L313.8 171.7L314 171.7L314.2 171.8ZM323.9 176.6L323.6 176.7L323.4 176.7L323.1 176.8L322.8 176.8L320.8 173.3L318.8 169.7L316.8 166.1L314.8 162.4L316 163.1L317.2 163.8L318.4 164.5L319.6 165.2L313.5 163.9L307.4 162.6L301.4 161.4L295.3 160.3L295.3 159.5L295.3 158.6L295.3 157.8L295.3 157L300.5 158L305.7 159.1L310.9 160.2L316 161.3L317.1 160.9L318.2 160.5L319.3 160.1L320.4 159.7L320.5 159.7L320.6 159.8L320.8 159.8L320.9 159.9L321.7 164.1L322.4 168.3L323.2 172.5L323.9 176.6ZM316.4 203.3L318.5 200L320.6 196.7L322.8 193.5L324.9 190.4L325.2 190.5L325.5 190.6L325.8 190.7L326.2 190.8L325.2 194.9L324.3 199L323.4 203.2L322.5 207.4L322.2 207.4L322 207.4L321.8 207.4L321.6 207.5L320.6 206.8L319.6 206.2L318.6 205.6L317.6 205L312.1 205L306.5 205L300.9 205L295.3 205L295.3 204.2L295.3 203.3L295.3 202.5L295.3 201.6L301.6 201.7L307.9 201.8L314.2 201.9L320.5 202L319.5 202.3L318.4 202.7L317.4 203L316.4 203.3ZM284.3 205L284.3 204.7L284.3 204.3L284.3 204L284.3 203.7L285.3 203.3L286.4 202.8L287.4 202.4L288.4 202L288.4 191.2L288.4 180.3L288.4 169.5L288.4 158.6L287.4 158L286.4 157.5L285.3 156.9L284.3 156.3L284.3 156L284.3 155.6L284.3 155.3L284.3 155L289 155.8L293.6 156.6L298.2 157.5L302.9 158.5L302.9 170.1L302.9 181.7L302.9 193.4L302.9 205L298.2 205L293.6 205L289 205L284.3 205Z"/><clipPath id="bill-battle-cut"><use href="#bill-battle"/></clipPath></defs>
 <path fill="#ab4229" d="M116 70.4L119.312 75L116 79.6L112.688 75Z"/><path fill="#ab4229" d="M274 70.4L277.312 75L274 79.6L270.688 75Z"/><path fill="#211c2a" d="M98.8 96.7L95.4 95.6L95.4 94.8L112 94.8L112 95.6L107.9 96.6L117.5 111L116.2 111.1L124.7 96.6L120.7 95.6L120.7 94.8L130.1 94.8L130.1 95.6L126.7 96.7L117.6 111.9L117.6 125.2L121.2 126.2L121.2 127L105.8 127L105.8 126.2L109.5 125.2L109.5 112L98.8 96.7ZM137.1 126.2Q138.6 126.2 139.6 125.1Q140.6 124 141.1 121.8Q141.5 119.5 141.5 116Q141.5 112.3 141.1 109.8Q140.7 107.3 139.7 106Q138.7 104.8 137 104.8Q135.4 104.8 134.5 105.9Q133.5 107 133 109.2Q132.6 111.5 132.6 115Q132.6 118.7 133 121.2Q133.4 123.7 134.4 124.9Q135.4 126.2 137.1 126.2ZM136.8 127.6Q133.4 127.6 130.8 126Q128.1 124.5 126.6 121.8Q125.1 119.1 125.1 115.5Q125.1 112 126.7 109.2Q128.3 106.5 131.1 105Q133.8 103.4 137.3 103.4Q140.7 103.4 143.4 104.9Q146 106.4 147.5 109.2Q148.9 111.9 148.9 115.4Q148.9 119 147.3 121.8Q145.7 124.5 143 126Q140.2 127.6 136.8 127.6ZM160.2 119.5Q160.2 120.7 160.6 121.5Q160.9 122.2 161.7 122.6Q162.5 123 163.7 123Q164.9 123 166 122.6Q167.2 122.2 168.2 121.7L168.3 122.2Q166.6 123.9 165.4 125Q164.2 126 163.2 126.5Q162.3 127.1 161.3 127.3Q160.4 127.5 159.2 127.5Q156.1 127.5 154.6 125.8Q153.1 124 153.1 120.7L153.1 106.3L149.9 105L149.9 104.2L160.3 103.7L160.2 106L160.2 119.5ZM167.5 127.8L167.1 123.5L167.1 106.2L164.1 105L164.1 104.2L174.5 103.7L174.2 106L174.2 123.8Q174.4 123.9 174.8 124.1Q175.2 124.3 175.7 124.6Q176.2 124.8 176.7 125.1Q177.2 125.4 177.6 125.6L177.6 126.1L167.9 127.8L167.5 127.8ZM195.8 103.5Q197 103.5 197.7 104.2Q198.4 105 198.4 106.2Q198.4 107.7 197.4 108.8Q196.4 109.8 195 109.8Q194.1 109.8 193.5 109.7Q192.8 109.5 192.2 109.4Q191.5 109.2 190.7 109.2Q190 109.2 189.5 109.4Q188.9 109.5 188.4 109.9Q188 110.2 187.5 110.7L187.4 109.7Q189.3 107.6 190.6 106.4Q191.8 105.1 192.8 104.5Q193.7 103.9 194.3 103.7Q195.1 103.5 195.8 103.5ZM188.1 107.9L188.1 125.6L191.2 126.3L191.2 127L178.5 127L178.5 126.3L181.1 125.6L181.1 109.1Q180.8 108.8 180.4 108.5Q180.1 108.2 179.5 107.7Q179 107.2 178.2 106.4L178.2 105.9L187.8 103.3L188.1 103.3L188.1 107.9ZM212 107.2L211.2 107.8L207.1 106L207.1 105.3L211.5 103.5L214.3 104L225.2 104L224.8 107.2L212 107.2ZM218 125.6L221 126.3L221 127L208.3 127L208.3 126.3L210.8 125.6L210.8 104.9Q210.8 102.3 211.7 100.2Q212.6 98.1 214.2 96.6Q215.8 95.1 218.1 94.3Q220.4 93.5 223.2 93.5Q224.9 93.5 226.1 93.8Q227.2 94 228 94.4Q228.8 94.8 229.1 95.4Q229.5 96 229.5 96.7Q229.5 97.8 228.8 98.5Q228 99.3 227 99.3Q226.8 99.3 226.1 98.7Q225.5 98.1 224.6 97.3Q223.8 96.5 222.8 95.9Q221.7 95.3 220.7 95.3Q219.7 95.3 219.1 95.7Q218.6 96.1 218.2 96.9Q218 97.8 218 99.1L218 125.6ZM228 100.9Q226.2 100.9 225.2 99.8Q224.2 98.6 224.2 97.2Q224.2 95.7 225.2 94.7Q226.2 93.7 228 93.7Q229.7 93.7 230.7 94.7Q231.7 95.7 231.7 97.2Q231.7 98.6 230.7 99.8Q229.7 100.9 228 100.9ZM231.8 103.3L231.8 107.9L231.8 125.6L234.2 126.3L234.2 127L222.2 127L222.2 126.3L224.7 125.6L224.7 109.1Q224.4 108.9 224 108.5Q223.6 108.1 223.1 107.6Q222.5 107.1 221.8 106.4L221.8 105.9L231.4 103.3L231.8 103.3ZM253.1 103.5Q254.3 103.5 255 104.2Q255.7 105 255.7 106.2Q255.7 107.7 254.7 108.8Q253.7 109.8 252.3 109.8Q251.4 109.8 250.8 109.7Q250.1 109.5 249.4 109.4Q248.8 109.2 248 109.2Q247.3 109.2 246.8 109.4Q246.2 109.5 245.7 109.9Q245.3 110.2 244.8 110.7L244.7 109.7Q246.6 107.6 247.8 106.4Q249.1 105.1 250 104.5Q250.9 103.9 251.6 103.7Q252.3 103.5 253.1 103.5ZM245.4 107.9L245.4 125.6L248.4 126.3L248.4 127L235.8 127L235.8 126.3L238.3 125.6L238.3 109.1Q238 108.8 237.7 108.5Q237.4 108.2 236.8 107.7Q236.3 107.2 235.5 106.4L235.5 105.9L245.1 103.3L245.4 103.3L245.4 107.9ZM266.1 103.4Q268 103.4 269.3 103.7Q270.7 104 272.2 104.6L273.1 110.8L272.4 110.8L268.8 104.7L270.8 106.7Q269.6 105.5 268.5 105.1Q267.4 104.6 266.1 104.6Q264.1 104.6 263 105.4Q262 106.1 262 107.6Q262 108.4 262.4 109.1Q262.8 109.8 264 110.4Q265.2 111.1 267.6 111.9Q269.4 112.5 270.7 113.2Q271.9 114 272.6 115Q273.4 115.9 273.7 117.1Q274 118.2 274 119.5Q274 121.9 272.7 123.7Q271.4 125.5 269.2 126.5Q267 127.6 264.1 127.6Q261.9 127.6 260.4 127.2Q258.8 126.9 257.7 126.3L256.4 119.1L257.2 119.1L261.4 126.4L260.1 125.1Q260.7 125.5 261.4 125.8Q262.1 126.1 262.8 126.2Q263.6 126.3 264.3 126.3Q266.2 126.3 267.6 125.4Q268.9 124.4 268.9 122.3Q268.9 121.6 268.7 120.9Q268.4 120.3 267.8 119.7Q267.1 119.1 266 118.6Q264.9 118.1 263.3 117.6Q261.1 116.9 259.7 115.9Q258.3 115 257.7 113.7Q257 112.4 257 110.7Q257 108.5 258.2 106.8Q259.4 105.2 261.5 104.3Q263.6 103.4 266.1 103.4ZM285.7 120.3Q285.7 121.8 286.6 122.6Q287.6 123.4 289.4 123.4Q290.4 123.4 291.6 123.2Q292.7 123 294.2 122.6L294.2 123.6Q291.9 125.2 290.3 126Q288.8 126.9 287.5 127.2Q286.3 127.6 285 127.6Q283.1 127.6 281.7 126.9Q280.3 126.2 279.5 124.7Q278.7 123.2 278.7 120.9L278.7 108L275.3 105.5L275.3 105Q275.6 104.8 276.3 104.4Q277.1 104 278.1 103.4Q279.2 102.8 280.4 102.1Q281.7 101.3 282.9 100.6Q284.2 99.9 285.4 99.2L285.7 99.2L285.7 104.6L285.7 120.3ZM283 107.2L283 104L293.5 104L293 107.2L283 107.2Z"/>
 <g fill="#211c2a" stroke="#211c2a" stroke-width="2.6" stroke-linejoin="round"><use href="#bill-battle" x="0.27" y="0.35"/><use href="#bill-battle" x="0.53" y="0.71"/><use href="#bill-battle" x="0.80" y="1.06"/><use href="#bill-battle" x="1.06" y="1.42"/><use href="#bill-battle" x="1.33" y="1.77"/><use href="#bill-battle" x="1.59" y="2.12"/><use href="#bill-battle" x="1.86" y="2.48"/><use href="#bill-battle" x="2.12" y="2.83"/><use href="#bill-battle" x="2.39" y="3.18"/><use href="#bill-battle" x="2.65" y="3.54"/><use href="#bill-battle" x="2.92" y="3.89"/><use href="#bill-battle" x="3.18" y="4.25"/><use href="#bill-battle" x="3.45" y="4.60"/></g>
 <use href="#bill-battle" fill="#f4dfb4" stroke="#f4dfb4" stroke-width="2.6" stroke-linejoin="round"/><use href="#bill-battle" fill="#ab4229"/>
 <path clip-path="url(#bill-battle-cut)" fill="#f59a5e" opacity=".38" d="M50 120H340V176Q195 160 50 180Z"/>
 <path fill="none" stroke="#211c2a" stroke-width="1.5" stroke-linecap="round" d="M58 221H150M240 221H332"/><path fill="#ab4229" d="M195 215L199.32 221L195 227L190.68 221Z"/><path fill="#211c2a" d="M176 217.6L178.448 221L176 224.4L173.552 221Z"/><path fill="#211c2a" d="M214 217.6L216.448 221L214 224.4L211.552 221Z"/></svg>`
export const welcomePortalHTML=()=>`<div class="port-landing playbill">
 <div class="bill-paper" data-user-text><h2 id="welcome-portal-title">${billLetters}<span class="sr-only">Your first battle</span></h2><p class="bill-new">New here?</p>
 ${billKing()}
 <p id="welcome-portal-description" class="bill-words"><strong>Four short battles.</strong> <span>I’ll show you how to win.</span></p>
 <span class="sr-only" hidden id="welcome-portal-summary">${welcomeHelp}</span></div>
 <div class="bill-actions"><svg class="bill-rope" aria-hidden="true" focusable="false" viewBox="0 0 390 16" preserveAspectRatio="none" fill="none"><path d="M-6 4Q195 20 396 4" stroke="#5f3a2c" stroke-width="4.4"/><path d="M-6 4Q195 20 396 4" stroke="#c99757" stroke-width="3"/><path d="M-6 4Q195 20 396 4" stroke="#5f3a2c" stroke-width="2.85" stroke-dasharray="1 3.75" opacity=".55"/></svg>
 <button id="first-tutorial-start" class="bill-cloth" type="button">${emblem('battle')}<span>Start training</span></button>
 <div class="bill-last">${billLantern('left')}<button id="first-tutorial-skip" class="bill-cloth" type="button"><span>Skip training</span></button>${billLantern('right')}</div>
 <p class="sr-only">Replay any battle in Settings → Help &amp; Tutorials.</p></div></div>`
export function bindWelcomePortal(dialog,{choose,reduced}){
 // The visible sentence includes interactive glossary buttons. Keep the spoken summary plain.
 dialog.setAttribute('aria-describedby','welcome-portal-summary')
 dialog.tabIndex=-1
 dialog.focus({preventScroll:true})
 for(const button of dialog.querySelectorAll('#first-tutorial-start, #first-tutorial-skip')){
  button.onclick=async()=>{
   if(dialog.hasAttribute('aria-busy'))return
   dialog.setAttribute('aria-busy','true')
   const choice=button.id==='first-tutorial-start'?'tutorial':'skip'
   try{
    if(!reduced()&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&dialog.animate)
     await dialog.animate([{opacity:1},{opacity:.3}],{duration:170,easing:'ease-in',fill:'forwards'}).finished.catch(()=>{})
    await choose(choice)
   }finally{
    if(dialog.isConnected){
     dialog.getAnimations().forEach(a=>a.cancel())
     dialog.removeAttribute('aria-busy')
    }
   }
  }
 }
}
export function dock(tab,tabs){
 return '<nav class="garden-dock port-dock lr-dock" aria-label="Main menu" data-current="'+tab+'">'+tabs.map(([id,title])=>`<button type="button" class="lr-place" data-home-tab="${id}" aria-label="${title}" ${id===tab?'aria-current="page"':''}>
  ${dockFace(id,title)}</button>`).join('')+moreButton(!tabs.some(([id])=>id===tab))+'</nav>'
}
export function learnLanding({settingsHTML}){
 return `<div class="home-art-plane port-learn" data-approved-secondary="learn">
 <details class="secondary-settings"><summary aria-label="Settings">${mark('settings')}</summary><div class="home-ill-menu-panel secondary-settings-panel">${settingsHTML}</div></details>
 ${crossing('patch',1)}<h1 class="harbor-title">Learn</h1>
 <section class="port-study"><h2><span class="quay-heading">Field guide</span></h2>
 ${[['tutorial','Guided first match'],['rules','How to play'],['factions','Factions'],['keywords','Glossary'],['puzzles','Tactical puzzles']].map(([id,label])=>`<button type="button" data-learn="${id}" class="port-command ${id==='tutorial'?'port-primary':''}">${id==='tutorial'?rally(label):ticket+emblem(id)+label}</button>`).join('')}</section>
 </div>`
}
// Factions landing, "four windows": a street wall, one arched window per house with its general,
// and a shop sign cut to the faction's own shape for the words. Both controls stay real buttons.
const houseTone={robots:'#1c5f63',aliens:'#953725',squirrels:'#914b21',frost:'#2f5d80'}
const houseEdge={robots:'#8fd0c0',aliens:'#ffbf92',squirrels:'#ffd48c',frost:'#c5e9f0'}
// Painted street behind each window: [land sheet, crop x, y, width, height, mirrored]. Sheets are the board lands already cached offline.
const houseView={robots:[0,330,60,694,700,1],aliens:[2,0,0,560,560,0],squirrels:[3,90,0,630,620,0],frost:[1,260,0,700,690,0]}
// General seen from behind, cut from the cast sheet e0.png: [x, y, width, height on the sheet, width drawn in the 174-wide window]
const houseFigure={robots:[35,669,242,273,133],aliens:[337,693,298,250,150],squirrels:[651,692,279,249,146],frost:[977,681,270,261,152]}
const signShape={
 robots:'M8 0H166V8H174V76H166V84H8V76H0V8H8Z',
 aliens:'M0 30Q10 -6 87 -6Q164 -6 174 30Q175 78 152 82Q130 90 87 87Q44 90 22 82Q-1 78 0 30Z',
 squirrels:'M3 7L30 1 80 4 128 -1 172 5 175 30 171 52 174 78 140 84 92 81 40 86 1 80 4 56 -1 30Z',
 frost:'M16 0H158L174 18V58L154 82 130 79 116 90 95 80 73 91 44 79 20 84 0 58V18Z'
}
const signDetail={
 robots:[[13,7],[161,7],[13,77],[161,77]].map(([x,y])=>`<circle cx="${x+.8}" cy="${y+1.6}" r="2.6" fill="#120c14" opacity=".5"/><circle cx="${x}" cy="${y}" r="2.6" fill="#c98a3f"/><circle cx="${x-.8}" cy="${y-.8}" r="1.1" fill="#ffe6a8"/>`).join(''),
 aliens:'',
 squirrels:[18,41,66].map(g=>`<path d="M0 ${g}q50 -5 90 1t90 -2" fill="none" stroke="#552410" stroke-width="1.2" opacity=".27"/>`).join(''),
 frost:'<path d="M0 18L40 92M174 18L114 92M158 0L134 92" fill="none" stroke="#bfe2ea" stroke-width="1.1" opacity=".23"/>'
}
function houseSign(id){
 return `<svg aria-hidden="true" class="fac-sign-board" viewBox="0 0 174 92" preserveAspectRatio="none" focusable="false">
 <defs><linearGradient id="fac-sheen-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0c8" stop-opacity=".22"/><stop offset=".3" stop-color="#fff0c8" stop-opacity="0"/><stop offset="1" stop-color="#0b0712" stop-opacity=".32"/></linearGradient>
 <clipPath id="fac-cut-${id}"><path d="${signShape[id]}"/></clipPath></defs>
 <path d="${signShape[id]}" fill="#0b0f18" opacity=".5" transform="translate(0 5)"/>
 <path d="${signShape[id]}" fill="${houseTone[id]}"/>
 <g clip-path="url(#fac-cut-${id})"><rect x="-2" y="-8" width="178" height="100" fill="url(#fac-sheen-${id})"/>${id==='robots'?'':signDetail[id]}</g>
 <path d="${signShape[id]}" fill="none" stroke="${houseEdge[id]}" stroke-width="1.6" vector-effect="non-scaling-stroke"/>${id==='robots'?signDetail[id]:''}
 <g fill="#ffda91" aria-hidden="true">
  <path d="M23 16Q38 14.1 54 15L60 16L54 17Q38 17.9 23 16ZM151 16Q136 14.1 120 15L114 16L120 17Q136 17.9 151 16Z"/>
  <path d="M59 16l4 -2.6 4 2.6 -4 2.6ZM115 16l-4 -2.6 -4 2.6 4 2.6Z"/>
 </g>
 </svg>`
}
function houseWindow(id){
 const [sheet,vx,vy,vw,vh,mirror]=houseView[id],[fx,fy,fw,fh,width]=houseFigure[id],height=+(width*fh/fw).toFixed(1),tone=houseTone[id]
 return `<svg aria-hidden="true" class="fac-window-art" viewBox="-3 -3 180 222" focusable="false">
 <defs><clipPath id="fac-arch-${id}"><path d="M8 212V87A79 79 0 0 1 166 87V212Z"/></clipPath>
 <linearGradient id="fac-dusk-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tone}" stop-opacity=".1"/><stop offset=".55" stop-color="${tone}" stop-opacity=".3"/><stop offset="1" stop-color="#120c18" stop-opacity=".62"/></linearGradient>
 <radialGradient id="fac-glow-${id}"><stop offset="0" stop-color="#ffe7b0" stop-opacity=".55"/><stop offset="1" stop-color="#ffe7b0" stop-opacity="0"/></radialGradient></defs>
 <path d="M0 212V87A87 87 0 0 1 174 87V212Z" fill="#0b0f18" opacity=".45" transform="translate(0 5)"/>
 <path d="M0 212V87A87 87 0 0 1 174 87V212Z" fill="#2b2030" stroke="#c98f4e" stroke-width="1.5" stroke-opacity=".9"/>
 <g clip-path="url(#fac-arch-${id})"><g${mirror?' transform="translate(174 0) scale(-1 1)"':''}><svg x="5" y="2" width="164" height="212" viewBox="${vx} ${vy} ${vw} ${vh}" preserveAspectRatio="none"><image href="ferry/land${sheet}.png" width="1024" height="1536"/></svg></g>
 <rect width="174" height="214" fill="url(#fac-dusk-${id})"/><ellipse cx="87" cy="110" rx="86" ry="90" fill="url(#fac-glow-${id})"/>
 <svg class="fac-figure" x="${87-width/2}" y="${+(212-height).toFixed(1)}" width="${width}" height="${height}" viewBox="${fx} ${fy} ${fw} ${fh}" preserveAspectRatio="none"><image href="ferry/e0.png" width="1619" height="971"/></svg></g>
 <path d="M8 212V87A79 79 0 0 1 166 87V212Z" fill="none" stroke="#140d18" stroke-width="2.4"/>
 </svg>`
}
const lamp=(x,k)=>`<g transform="translate(${x} 38) scale(${k})"><circle cy="15" r="62" fill="url(#fac-lamp-halo)"/><path d="M0 -8V-1" stroke="#3b2430" stroke-width="1.8"/><path d="M-7 -2H7L9 3H-9Z" fill="#8c3a28"/><path d="M-9 3H9Q15 14 9 26H-9Q-15 14 -9 3Z" fill="url(#fac-lamp-glass)"/><path d="M-3.4 3Q-6 14 -3.4 26M3.4 3Q6 14 3.4 26M-12 10H12M-12 19H12" fill="none" stroke="#b8622d" stroke-width=".9" opacity=".75"/><path d="M-9 26H9L6.5 30H-6.5Z" fill="#8c3a28"/><path d="M0 30V39M-2 33V38M2 33V38" stroke="#d9843f" stroke-width="1.4"/></g>`
const streetMast=`<svg aria-hidden="true" class="fac-mast-art" viewBox="0 0 390 100" focusable="false">
 <defs><radialGradient id="fac-lamp-halo"><stop offset="0" stop-color="#ffc367" stop-opacity=".55"/><stop offset=".35" stop-color="#ff9d45" stop-opacity=".2"/><stop offset="1" stop-color="#ff9d45" stop-opacity="0"/></radialGradient>
 <radialGradient id="fac-lamp-glass" cx="0" cy="14" r="17" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff6cf"/><stop offset=".55" stop-color="#ffd07a"/><stop offset="1" stop-color="#e58a3c"/></radialGradient></defs>
 <path d="M-6 8Q195 26 396 8" fill="none" stroke="#5f3a2c" stroke-width="4.4"/><path d="M-6 8Q195 26 396 8" fill="none" stroke="#c99757" stroke-width="3"/><path d="M-6 8Q195 26 396 8" fill="none" stroke="#5f3a2c" stroke-width="2.85" stroke-dasharray="1 3.75" opacity=".55"/>
 <path d="M112 17V34M278 17V34" fill="none" stroke="#c99757" stroke-width="3"/>
 <path d="M84 28H306Q314 28 316 36L326 58 316 80Q314 88 306 88H84Q76 88 74 80L64 58 74 36Q76 28 84 28Z" fill="#0b0f18" opacity=".5" transform="translate(0 5)"/>
 <path d="M84 28H306Q314 28 316 36L326 58 316 80Q314 88 306 88H84Q76 88 74 80L64 58 74 36Q76 28 84 28Z" fill="#a63f28"/>
 <path d="M86 33H304Q310 33 312 38L320 58 312 78Q310 83 304 83H86Q80 83 78 78L70 58 78 38Q80 33 86 33Z" fill="none" stroke="#f1b75b" stroke-width="1.6"/>
 <g fill="#f8c574"><path d="M79 58Q89 57 94 52Q94 57 106 58Q94 59 94 64Q89 59 79 58ZM311 58Q301 57 296 52Q296 57 284 58Q296 59 296 64Q301 59 311 58Z"/>
 <path d="M101 52L106 49L104 54ZM289 52L284 49L286 54Z"/></g>
 ${lamp(34,.95)}${lamp(356,.95)}
 </svg>`
export function factionLanding(){
 return `<div class="home-art-plane port-factions fac-windows" data-approved-secondary="factions">
 <header class="fac-mast">${streetMast}<h1>Factions</h1></header>
 <div class="fac-street">
 ${Object.entries(factions).map(([id,[faction,name,leader,ability]])=>`
 <section class="port-house" data-clan="${id}">
 <button type="button" class="fac-sign" data-open-faction="${id}" aria-label="${faction}">${houseSign(id)}<small><i>The</i></small><strong>${faction.replace(/^The /,'')}</strong><span>${ability.replace('&','&amp;')}</span></button>
 <button type="button" class="fac-window" data-unit-info="${leader}" aria-label="${name}, general. Open details">${houseWindow(id)}<b>${name}</b></button>
 </section>`).join('')}
 </div>
 </div>`
}
// A continuous strip of painted coast anchors utility pages to the same
// harbor. The actual title and close button stay live at every zoom level.
const headland=`<svg class="log-headland" viewBox="0 0 360 76" preserveAspectRatio="none" aria-hidden="true">
 <path fill="#233747" d="M0 0H360V76H0Z"/>
 <path fill="#2e5861" d="M0 13L72 39 119 47 204 48 270 39 330 18 360 25V76H0Z"/>
 <circle fill="#f4b969" cx="53" cy="39" r="23"/><circle fill="#ffe7a6" cx="53" cy="39" r="17"/>
 <path fill="#477d79" d="M0 52L30 40 48 44 67 39 92 52 123 54 146 49 202 51 235 54 277 41 299 45 358 30 360 76H0Z"/>
 <path fill="#254954" d="M0 62L66 55 92 59 174 56 239 57 295 54 360 48V76H0Z"/>
 <path fill="#162d39" d="M0 29L17 41 30 46 43 58 76 62 37 63 30 69H0ZM254 61L280 57 301 47 323 50 360 39V76H338L329 69 301 67 311 63Z"/>
 <path fill="#b94b32" d="M49 57L60 30Q62 49 80 56Z"/><path fill="#ffe7ac" d="M58 31L43 54 53 53Z"/>
 <path fill="#222536" d="M43 56Q59 60 86 56L78 62H51ZM287 55L292 28H301L304 55Z"/>
 <path fill="#d46740" d="M289 28L296 19 304 28ZM293 37H301L302 43 292 46Z"/>
 <path fill="#ffde90" d="M293 29H300V35H293Z"/><path class="log-ray" fill="#ffde90" d="M296 32L237 39 292 34Z"/>
 <path class="log-tide" stroke="#edbe78" fill="none" d="M50 65L82 64M63 68L72 67M270 65L305 65"/><path stroke="#edbe78" fill="none" d="M92 64H157L167 67M193 67L203 64H268"/>
 <path fill="#f9cc83" d="M180 60L186 65 180 70 174 65ZM26 8L27 12 30 13 27 14 26 18 25 14 22 13 25 12ZM257 10L258 12 261 13 258 14 257 17 256 14 253 13 256 12Z"/>
</svg>`
const nightWatch=`<svg class="log-headland" viewBox="0 0 360 76" preserveAspectRatio="none" aria-hidden="true">
 <path fill="#213546" d="M0 0H360V76H0Z"/>
 <path fill="#27505c" d="M0 52Q48 34 88 57T193 61T360 38V76H0Z"/>
 <path fill="#36686d" d="M0 67Q59 45 107 65T244 59T360 60V76H0Z"/>
 <g transform="translate(53 36)" stroke="#e6b878">
  <circle r="18" fill="#1b3646"/><circle r="15" fill="none" opacity=".5"/>
  <path d="M0-25L4-5L21 0L4 4L0 22L-4 4L-20 0L-4-5Z" fill="#b86944"/>
  <path d="M0-25V0L-4-5ZM21 0H0L4-5ZM0 22V0L4 4ZM-20 0H0L-4 4Z" fill="#ffe1a3" stroke="none"/>
 </g>
 <path fill="#ffdd9b" d="M82 13L83 16L86 17L83 18L82 21L81 18L78 17L81 16ZM267 7L269 12L274 14L269 16L267 21L265 16L260 14L265 12ZM182 60L188 65L182 70L176 65Z"/>
 <path fill="none" stroke="#e6b878" d="M66 65H170M194 65H292"/>
</svg>`
function harborSettings(panel){
 const menu=panel.closest('details')
 const title=panel.querySelector('.guide-sign,h2')
 if(!menu||!title)return
 panel.classList.add('log-settings','guidebook')
 const head=document.createElement('header')
 head.className='log-cap'
 head.innerHTML=headland+'<button type="button" class="log-dismiss" aria-label="Close settings">×</button>'
 title.replaceWith(head)
 head.prepend(title)
 const release=document.createElement('small')
 release.className='relay-version'
 release.textContent='v'+RELEASE_VERSION
 head.append(release)
 // Only a scrolled list needs paper behind the title.
 panel.addEventListener('scroll',()=>head.classList.toggle('scrolled',panel.scrollTop>2),{passive:true})
 head.querySelector('button').onclick=()=>{
   menu.open=false
   menu.querySelector('summary').focus({preventScroll:true})
 }
 const modes=panel.querySelector('.mode-switch')
 if(modes)modes.insertAdjacentHTML('beforebegin','<div class="log-rule" aria-hidden="true">Battle mode</div>')
 const guide=panel.querySelector('#learn')
 if(guide){guide.classList.remove('icon-btn');guide.style.setProperty('width','100%','important');guide.style.setProperty('max-width','none','important');guide.textContent='Help & Tutorials';guide.setAttribute('aria-label','Help & Tutorials');head.after(guide)}
 const rows={'#learn':'learn','#home-difficulty':'custom','#home-ai-opponents':'friend','.arena-row':'battle','#customize':'decks','#resume':'battle','#resume-online':'battle','#secondary-settings-trigger':'settings'}
 for(const [key,id] of Object.entries(rows)){
   const el=panel.querySelector(key)
   if(!el)continue
   const caption=document.createElement('span')
   caption.className='log-caption'
   caption.append(...el.childNodes)
   el.classList.add('log-option')
   el.append(caption)
   el.insertAdjacentHTML('afterbegin',id==='settings'?mark(id):emblem(id))
   el.insertAdjacentHTML('beforeend',mark())
 }
 const privacy=panel.querySelector('.home-privacy-link')
 if(!window.RELAY_STANDALONE&&/^https?:$/.test(location.protocol)){
  const check=document.createElement('a')
  check.className='relay-check-update'
  check.href='./about/update/'
  check.textContent='Check for updates'
  check.onclick=event=>{
   if(!navigator.onLine){event.preventDefault();check.textContent='Offline · tap to retry'}
  }
  panel.append(check)
 }
 if(privacy)panel.append(privacy)
}
export function themeDialog(dialog,active){
 for(const panel of dialog.querySelectorAll('.home-ill-menu-panel'))harborSettings(panel)
 const plane=dialog.querySelector('[data-cohesive-home]')
 for (const el of dialog.querySelectorAll('#home-sound,.home-top:has(+.home-account) #learn'))el.innerHTML=mark(el.id==='learn'?'help':(el.getAttribute('aria-label')||'').includes('off')?'sound':'mute')
 for (const el of dialog.querySelectorAll('.chapter-choice'))el.insertAdjacentHTML('afterbegin',mark(el.id==='play-create'?'campaign':el.id==='play-signin'?'friend':'battle'))
 if(plane){
   dressLanternHome(plane)
 }
 const house=dialog.querySelector('.home-shell')
 if(house)house.dataset.harborTab=house.querySelector('.garden-dock')?.dataset.current||'account'
 if(!house&&!dialog.querySelector('.port-landing,.fc-detail'))dialog.classList.add('port-sheet')
 themeProgress(dialog)
 prepareLog(dialog)
}
function prepareLog(dialog){
 // Only simple paper pages use the cap. Battle inspectors, the rope menu,
 // and the crew, deck and league murals have their own illustrated frames.
 const target=dialog.querySelector('.home-account')||dialog
 const sign=target.querySelector('h2')
 if(dialog.matches('.result-sheet')){
   // Outcomes, medal names and crew names are summary text. Turning words in
   // them into rules buttons fragments both lines and focus order.
   for(const summary of dialog.querySelectorAll('.eyebrow,h2,p,.rs-table,.rs-mvp,.rs-record,.rs-earned'))summary.dataset.userText=''
   dialog.querySelector('#rematch,#online-retry,#campaign-retry,#retry-training')?.insertAdjacentHTML('afterbegin',emblem('battle'))
   return
 }
 const plain=dialog.classList.contains('standard-sheet')&&!dialog.querySelector('.fp-mural,.painted-popup,.fc-detail,.crew-hero,.setup-shell,.rk-head,.rp-menu,.rv-mast,.battle-info,.fp-panel')&&!dialog.matches('.battle-evo-sheet,.reward-page:not(.result-sheet),.reserve-journal,.rope-pause,.battle-info,.fp-sheet')
 if(sign&&(target!==dialog||plain||dialog.matches('.guide-board,.first-chapter-sheet,.journal-sheet,.saved-match-sheet'))){
   target.classList.add('log-paper')
   if(sign.matches('.guide-sign')){sign.textContent=sign.textContent.trim();sign.classList.remove('guide-sign')}
   sign.classList.add('log-title')
   sign.insertAdjacentHTML('afterbegin',dialog.matches('.home-preferences-sheet,.guide-board')?nightWatch:headland)
 }
 for(const [selector,glyph] of Object.entries({'#rematch':'battle','#watch':'rules','#again':'custom','#keep-match':'battle'})){
   const el=target.querySelector(selector)
   if(el)el.insertAdjacentHTML('afterbegin',emblem(glyph))
 }
 if(target.matches('.fp-battle')){
   const choices={'battle-ranked':'battle','battle-practice':'tutorial','battle-campaign':'rules','battle-collection':'decks','battle-resume':'battle'}
   for(const [id,icon] of Object.entries(choices)){
     const item=target.querySelector('#'+id)
     if(!item)continue
     const [label,hint]=item.textContent.split(' · ')
     const copy=document.createElement('span')
     copy.textContent=label
     if(hint){
       const small=document.createElement('small')
       small.textContent=hint
       copy.append(small)
     }
     item.replaceChildren(copy)
     item.insertAdjacentHTML('afterbegin',emblem(icon))
     item.insertAdjacentHTML('beforeend',mark())
     item.classList.add('log-path')
   }
 }
 for(const pane of dialog.querySelectorAll('.help-body,.crew-page')){
   const sync=()=>pane.classList.toggle('log-has-more',pane.scrollHeight>pane.scrollTop+pane.clientHeight+6)
   const watch=new ResizeObserver(sync)
   watch.observe(pane)
   for(const child of pane.children)watch.observe(child)
   pane.addEventListener('scroll',sync,{passive:true})
   sync()
 }
 if(target.matches('.match-setup')){
   const view=target.querySelector('.setup-view'),footer=target.querySelector('.setup-foot')
   if(view&&footer){
     const cue=document.createElement('button')
     cue.className='log-scroll'
     cue.type='button'
     cue.textContent='More settings ↓'
     cue.onclick=()=>view.scrollBy({top:view.clientHeight*.78,behavior:'instant'})
     footer.before(cue)
     // At rest, stop at the last whole row. Keep the scroll height and
     // native details behavior intact for touch, keyboard and saved options.
     const trim=()=>{
       view.style.clipPath=''
       if(view.scrollTop>0||cue.hidden||view.contains(document.activeElement))return
       const edge=view.getBoundingClientRect().bottom
       for(const row of view.querySelectorAll('.setup-fold summary,.setup-card .setup-row,.setup-links,.setup-rules')){
         const {top,bottom}=row.getBoundingClientRect()
         if(top<edge&&bottom>edge+1&&top>view.getBoundingClientRect().top){
           view.style.clipPath='inset(0 0 '+Math.ceil(edge-top+1)+'px 0)'
           break
         }
       }
     }
     const sync=()=>{
       cue.hidden=view.scrollHeight-view.clientHeight-view.scrollTop<8
       if(!view.scrollTop)trim()
       else if(view.style.clipPath)view.style.clipPath=''
     }
     // Let the first tap on the summary reveal an expanded but off-screen row.
     const fold=view.querySelector('.setup-fold')
     fold?.querySelector('summary')?.addEventListener('click',event=>{
       if(!fold.open)return
       const first=fold.querySelector('.setup-card .setup-row')
       if(first&&first.getBoundingClientRect().bottom>view.getBoundingClientRect().bottom){
         event.preventDefault()
         view.style.clipPath=''
         view.scrollBy({top:fold.getBoundingClientRect().top-view.getBoundingClientRect().top,behavior:'instant'})
       }
     })
     view.addEventListener('focusin',()=>{view.style.clipPath=''})
     view.addEventListener('focusout',()=>requestAnimationFrame(trim))
     view.addEventListener('scroll',sync,{passive:true})
     const observer=new ResizeObserver(sync)
     observer.observe(view)
     for(const child of view.querySelectorAll(':scope > *,.setup-fold,.setup-card'))observer.observe(child)
     sync()
   }
 }
}
