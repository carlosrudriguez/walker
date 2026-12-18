// Turntable models. Y is up, +Z faces the viewer. Render with dev/souvenirs.mjs.
import { THREE, Bake, G, mulberry } from '../js/gfx/kit.js';

const pi = Math.PI;
const gold = '#f1ac32', blue = '#1750a0', white = '#fff5da', leaf = '#4d982e';
const around = (n, fn) => {
  for (let i = 0; i < n; i++) fn(2 * pi * i / n, i);
};

function model(id) {
  const b = new Bake();
  const random = mulberry(403);
  const add = (shape, colour, at, rot, scale, to) => b.add(shape, colour, { at, rot, scale, to, mat: 'flat' });
  const ball = (colour, at, scale, rot, to) => add(G.ico(1), colour, at, rot, scale, to);
  const disc = (colour, y, radius, h, bottom = radius) => add(G.cyl(radius, bottom, h, 32), colour, [0,y,0]);
  const rim = (colour, y, radius, thickness) => add(G.torus(radius, thickness), colour, [0,y,0], [pi/2,0,0]);
  const herb = (x,y,z) => around(3, a => ball(leaf, [x+.09*Math.sin(a),y,z+.09*Math.cos(a)], [.07,.035,.135], [0,a,0], '#a6df42'));

  switch (id) {
    case 'geneve': {
      const bar = (w, h, d, c, x, y, z) => add(G.rbox(w, h, d, 0.035), c, [x, y, z]);
      bar(1.18, 0.16, 2.03, '#612517', 0, 0, 0);
      for (let i = -1; i <= 1; i++)
        for (let j = 0; j < 2; j++) {
          bar(0.37, 0.15, 0.36, '#81331e', i * 0.39, 0.13, -0.81 + j * 0.39);
          bar(0.29, 0.03, 0.28, '#9b4924', i * 0.39, 0.206, -0.81 + j * 0.39);
        }
      bar(1.26, 0.32, 1.29, '#d3d9e3', 0, 0.025, 0.39);
      bar(1.28, 0.34, 1.14, '#d91e2d', 0, 0.025, 0.47);
      bar(0.18, 0.03, 0.61, white, 0, 0.2, 0.47);
      bar(0.61, 0.03, 0.18, white, 0, 0.2, 0.47);
      for (let i = 0; i < 9; i++)
        add(
          G.box(0.15, 0.04, 0.14),
          i % 2 ? '#b8becf' : '#e3ebff',
          [i * 0.14 - 0.56, 0.2, -0.18],
          [random() * 0.5, 0, (random() - 0.5) * 0.5]
        );
      break;
    }
    case 'amsterdam': {
      disc('#8a300d', 0, 0.97, 0.09);
      for (const y of [-0.093, 0.093]) disc('#db7216', y, 1, 0.11);
      for (let i = -8; i <= 8; i++) {
        let v = i * 0.113,
          l = 2 * Math.sqrt(0.985 - v * v);
        for (let a of [0, 1]) add(G.box(l, 0.052, 0.042), '#ffb245', a ? [0, 0.167, v] : [v, 0.167, 0], [0, a ? 0 : pi / 2, 0]);
      }
      rim('#f89a29', 0.15, 0.988, 0.036);
      break;
    }
    case 'berlin': {
      const pts = [
        [-0.65, 0, 0.52],
        [0.02, 0.17, -0.19],
        [0.62, 0, -0.72],
        [1, 0, -0.51],
        [0.99, 0, 0.08],
        [0.55, 0, 0.56],
        [0, 0, 0.68],
        [-0.55, 0, 0.56],
        [-0.99, 0, 0.08],
        [-1, 0, -0.51],
        [-0.62, 0, -0.72],
        [0, -0.08, -0.18],
        [0.65, 0.13, 0.52],
      ];
      add(G.tube(pts, 0.164, 80, 10), '#88310b', [0, 0, 0], undefined, undefined, '#ce6017');
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
      for (let i = 0; i < 84; i++) {
        const p = curve.getPoint(random()),
          a = random() * 2 - 1;
        add(G.box(0.048, 0.043, 0.055), white, [p.x, p.y + 0.162 * Math.cos(a), p.z + 0.162 * Math.sin(a)], [a, i, 0]);
      }
      break;
    }
    case 'belgrade': {
      disc('#f1e9c8', -0.16, 1.21, 0.1);
      rim('#275ba1', -0.1, 1.14, 0.029);
      ball('#c7681c', [0, 0, 0], [1.04, 0.2, 0.89], undefined, '#ffca68');
      for (let j = -2; j < 3; j++) {
        let x = j * 0.29 - 0.14;
        add(G.rbox(0.278, 0.28, 1.12 - random() * 0.16, 0.13), '#662416', [x, 0.27, 0], undefined, undefined, '#b35428');
        for (let i = 0; i < 12; i++)
          ball('#642311', [x + random() * 0.14 - 0.07, 0.41, random() * 0.8 - 0.4], [0.05, 0.013, 0.028], [0, i, 0]);
      }
      for (let i = 0; i < 23; i++)
        add(
          G.box(0.12, 0.105, 0.125),
          i % 4 ? white : '#ce93b1',
          [0.6 + random() * 0.28, 0.16 + random() * 0.16, random() * 0.8 - 0.4],
          [i, i * 0.4, 0]
        );
      herb(0.67, 0.39, 0.02);
      break;
    }
    case 'rio': {
      ball('#481811', [0, 0.08, 0], [0.79, 0.79, 0.79], undefined, '#883b23');
      for (let i = 0; i < 545; i++) {
        let a = i * 2.399963,
          t = Math.acos(1 - (2 * (i + 0.5)) / 545),
          s = 0.79 * Math.sin(t);
        add(
          G.cyl(0.033, 0.033, 0.154, 6),
          ['#542017', '#6e2a14', '#3a110c', '#963e21'][i % 4],
          [s * Math.cos(a), 0.08 + 0.79 * Math.cos(t), s * Math.sin(a)],
          [random() * pi, random() * pi, random() * pi]
        );
      }
      break;
    }
    case 'copenhagen': {
      // Royal blue tin, gilded bands, Danish flag and fluted vanilla rings.
      disc(blue, 0, .91, .7);
      for (const y of [-.34,-.26,.25,.36]) rim(gold,y,.91,.027);
      disc('#804218',.35,.89,.035);
      around(6, a => {
        const x = .57*Math.cos(a), z = .57*Math.sin(a);
        add(G.torus(.182,.088,6,16), '#cf691c', [x,.45,z], [pi/2,0,0]);
        around(14, t => ball('#e9841e',[x+.185*Math.sin(t),.49,z+.185*Math.cos(t)],[.071,.082,.108],[0,t+.4,0],'#ffe690'));
      });
      add(G.torus(.19,.11,8,16), '#ffbe52', [0,.52,0], [pi/2,0,0]);
      add(G.box(.55,.33,.07),'#dc1c26',[0,0,.915]);
      add(G.box(.07,.33,.02),white,[-.07,0,.954]);
      add(G.box(.55,.065,.02),white,[0,0,.957]);
      break;
    }
    case 'paris': {
      // A straight rolled croissant. Each profile point gives the distance
      // along the roll, the puffed radius and the colour of the next band.
      const crust = '#cd5d15', honey = '#e88122', toast = '#87310c';
      const profile = [[-1.15,0,toast],[-1.13,.126,crust],[-1.06,.166,honey],
        [-.98,.174,toast],[-.96,.235,crust],[-.89,.267,honey],[-.77,.31,crust],
        [-.68,.306,toast],[-.65,.388,honey],[-.52,.438,crust],[-.41,.42,toast],
        [-.38,.498,honey],[-.29,.558,crust],[-.15,.588,honey],[-.04,.551,crust],
        [.018,.52,toast],[.036,.428,crust],[.14,.512,honey],[.28,.487,crust],
        [.394,.418,toast],[.425,.343,honey],[.54,.397,crust],[.681,.339,toast],
        [.704,.299,honey],[.82,.305,crust],[.928,.239,toast],[.96,.173,crust],
        [1.06,.154,toast],[1.109,.105,toast],[1.115,0]];
      // Stagger the folds around the long axis and flatten the baked base.
      function pastryPoint(x,r,a) {
        const roll = 1-Math.abs(x)/1.16;
        const radius = r*(1+.038*Math.sin(3*a+x*5)+.024*Math.cos(7*a-x*3)+.012*Math.sin(9*a+x*12));
        return [x+roll*(.137*Math.sin(a+x*2)+.054*Math.cos(3*a+x*4)),
          Math.max(-.254,radius*.84*Math.cos(a)-.12*(1-roll)),
          radius*Math.sin(a)+.075*x*x];
      }
      for (let i=0;i<profile.length-1;i++) {
        const [x,r,colour] = profile[i];
        const [end,next] = profile[i+1];
        const band = G.lathe([[r,x],[next,end]],24);
        const pos = band.attributes.position;
        for (let j=0;j<pos.count;j++) {
          const a = Math.floor(j/2)*pi/12;
          pos.setXYZ(j,...pastryPoint(j%2 ? end : x,j%2 ? next : r,a));
        }
        band.computeVertexNormals();
        add(band,colour,null,null,1,colour === toast ? '#98350b' : colour === crust ? '#db701f' : '#f89938');
        if (end-x > .06 && r > .14) {
          // Thin irregular flakes catch the light on the top of the pastry.
          for (let k=0;k<8;k++) {
            const a = (random()-.5)*2.75;
            const t = .1+.8*random();
            const at = pastryPoint(x+t*(end-x), r+t*(next-r), a);
            ball(k%3 ? '#f9ab53' : '#ca611b',at,
              [.012+random()*.014,.009,.022+random()*.04],[a,random()*.6-.3,0]);
          }
        }
        // Fine golden lamination along the rolled edges.
        if (colour === toast && r>.17) {
          for (const offset of [-.048,-.019]) {
            const layer = Array.from({length:25},(_,j) =>
              pastryPoint(x+offset,r+.012,j*pi/12));
            add(G.tube(layer,.009,48,5),offset<-.03 ? '#ad470f' : '#f7a346');
          }
        }
      }
      break;
    }
    case 'london': {
      // Nonic pint glass with a bulge just below the lip.
      disc('#bbd7e6',-.83,.47,.13,.46);
      rim('#edfaff',-.87,.444,.034);
      add(G.lathe([[0,-.78],[.46,-.78],[.584,.29],[.64,.39],[.64,.46],
        [.598,.53],[.6,.69],[0,.69]],32),'#983003',null,null,1,'#ffb418');
      rim('#ffe098',.43,.634,.017);
      rim('#ecf6fd',.695,.6,.037);
      for (let i=0;i<46;i++) {
        const y=random()*1.02-.72, a=random()*2*pi, r=.466+(y+.78)*.116;
        ball('#ffcc61',[r*Math.sin(a),y,r*Math.cos(a)],.012+random()*.015);
      }
      for (const a of [-.7,1.05,2.5,4.1]) {
        const path = [[.47,-.66],[.58,.22],[.633,.38],[.64,.45],[.605,.59]];
        add(G.tube(path.map(([r,y])=>[r*Math.sin(a),y,r*Math.cos(a)]),.023),'#fff2c9');
      }
      disc(white,.751,.606,.145);
      around(13,a=>ball('#ffebbc',[.488*Math.sin(a),.809,.488*Math.cos(a)],[.162,.134+random()*.08,.17],null,'#ffffff'));
      ball(white,[0,.86,0],[.51,.177,.51]);
      for(const a of [-.57,-.32,.89]) {
        ball(white,[.605*Math.sin(a),.692,.605*Math.cos(a)],[.083,a===-.57?.28:.158,.073]);
      }
      break;
    }
    case 'barcelona': {
      disc('#283044',0,.97,.32,.79);
      for (const x of [-1,1]) add(G.torus(.225,.05,6,16),'#db3021',[x,.1,0],[pi/2,0,0],[1,1.25,1]);
      disc('#f79a09',.14,.92,.07);
      for (let i=0; i<135; i++) {
        const a = random()*2*pi, r = .85*Math.sqrt(random());
        ball(i%7 ? i%2 ? '#ffcf35' : '#ff9418' : leaf,[r*Math.sin(a),.18,r*Math.cos(a)],[.075,.046,.05],[0,a,0]);
      }
      around(4, a => {
        add(G.torus(.162,.066,6,14,4.6),'#ef4813',[.53*Math.sin(a),.235,.53*Math.cos(a)],[pi/2,0,-a]);
        ball('#182c44',[.58*Math.sin(a+.78),.25,.58*Math.cos(a+.78)],[.118,.09,.185],[0,a+.78,0]);
      });
      herb(0,.27,0);
      break;
    }
    case 'buenosaires': {
      // Butterfly the chorizo lengthwise, with both grilled faces tilted upwards.
      ball('#994014',[0,-.18,0],[1.06,.32,.54],null,'#e9a03b');
      const profile = [[0,-1.16],[.12,-1.12],[.184,-1.01],[.203,-.85],
        [.203,.85],[.184,1.01],[.12,1.12],[0,1.16]];
      // Leave a narrow hinge of browned skin under the cut.
      ball('#77210e',[0,.229,0],[1.115,.085,.14]);
      const cut = profile.map(([r,x]) => [x,r]).concat(
        profile.slice(1,-1).reverse().map(([r,x]) => [x,-r]));
      for (const side of [-1,1]) {
        const z = side*.409;
        ball('#a44e0c',[0,.059,z],[1.045,.325,.244],[side*.41,0,0],'#ffc55f');
        ball('#ffd88d',[0,.185,z*.71],[.976,.202,.162],[side*.6,0,0],'#fff0b6');

        const half = (geo, colour, x=0, y=0, dz=0) => {
          geo.translate(x,y,dz).rotateX(-side*.26);
          add(geo,colour,[0,.366,side*.218]);
        };
        const casing = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)),12,0,pi);
        half(casing.rotateZ(-pi/2).scale(1,1.39,1),'#902611');
        half(G.extrude(cut,.026).rotateX(-pi/2),'#922309');
        half(G.extrude(cut,.018).rotateX(-pi/2).scale(.974,1,.87),'#d95829',0,.017);
        for (let i=0;i<60;i++) {
          const fleck = G.ico(.012+random()*.017,0).scale(1.4,.45,1);
          half(fleck,i%4 ? '#b53e18' : '#ffaf67',random()*1.95-.975,.026,random()*.26-.13);
        }
        for (let i=-3;i<=3;i++) {
          half(G.box(.036,.012,.255+random()*.06).rotateY(.43+random()*.18),
            '#81260e',i*.257,.029);
        }
        for (let i=0;i<10;i++) {
          const colour = ['#37791d','#76a42a','#245d18','#ffda8d'][i%4];
          half(G.box(.087,.041,.065).rotateY(i),colour,random()*1.52-.76,.048,random()*.21-.105);
        }
      }
      break;
    }
    case 'mexico': {
      // Three open corn tortillas on a shallow white plate.
      add(G.lathe([[0,-.14],[.72,-.14],[.99,-.04],[1.09,.065],[1.07,.1],
        [.96,.065],[.77,0],[0,0]], 48), '#c7d6e1', null, null, 1, '#ffffff');
      const pork = ['#972109', '#ce3711', '#a72a0d', '#e24a13'];
      for (const [x,z,y] of [[.29,-.43,.045],[-.49,.07,.074],[.29,.44,.102]]) {
        add(G.lathe([[0,0],[.46,0],[.49,.02],[.48,.043],[.36,.032],[0,.032]], 24),
          '#bb6414', [x,y,z], null, 1, '#ffc45b');
        // Charred pork, pineapple, chopped onion and fresh coriander.
        for (let i=0; i<29; i++) {
          const a = i*2.4, r = .33*Math.sqrt(i/29) + random()*.033;
          const pos = [x+r*Math.sin(a), y+.13-.14*r, z+r*Math.cos(a)];
          add(G.box(.145,.108,.125), pork[i%4], pos, [random()*.6,a,random()*.55]);
        }
        around(3, a => {
          a += 3*x+2*z+random()*.55;
          add(G.box(.145,.088,.115), '#ffda52',
            [x+.175*Math.sin(a),y+.208,z+.175*Math.cos(a)], [.26,a,.2]);
          add(G.box(.096,.069,.085), '#fff9ea',
            [x+.215*Math.sin(a+1),y+.194,z+.215*Math.cos(a+1)], [.1,a,.23]);
          around(3, t => ball('#218522',
            [x+.12*Math.sin(a+1.3)+.045*Math.sin(t), y+.241, z+.12*Math.cos(a+1.3)+.045*Math.cos(t)],
            [.035,.018,.065], [0,t,0], '#61ba29'));
        });
      }
      // Tilt the cut lime towards the viewer so its segments read at icon size.
      const lime = (shape, colour, height) => add(shape.translate(0,height,0),
        colour, [-.43,.24,-.56], [.49,0,0]);
      lime(G.dome(.236).rotateX(pi), '#70ad0f', 0);
      lime(G.cyl(.231,.236,.025,24), '#76b913', .009);
      lime(G.cyl(.211,.211,.012,24), '#f4ffad', .024);
      around(9, (a,i) => lime(G.cyl(.193,.193,.012,5,1,false,a,.595),
        i%2 ? '#afcf1b' : '#cbe332', .033));
      lime(G.cyl(.028,.028,.015,9), '#ffffce', .038);
      break;
    }
    case 'rome': {
      // A low trattoria bowl with a double cobalt stripe.
      add(G.lathe([[0,-.23],[.53,-.23],[.83,-.09],[1.04,.09],[1.06,.14],
        [.98,.15],[.74,.055],[.54,0],[0,0]], 48), '#adc7de', null, null, 1, '#fffefa');
      rim(blue,.152,1.025,.023);
      rim(blue,.13,.92,.012);
      ball('#b85a06',[0,.071,0],[.73,.36,.73],null,'#ffd663');
      // Each strand coils up the mound with a slightly different radius and lift.
      for (let i=0; i<16; i++) {
        const points = [];
        for (let j=0; j<=56; j++) {
          const t = j/56, a = t*pi*3.5 + i*2.4;
          const r = .736-.56*t + .056*Math.sin(3*a+i) + .028*Math.cos(i);
          const y = .137+.39*t + .044*Math.sin(2*a+i*1.7);
          points.push([r*Math.sin(a),y,r*Math.cos(a)]);
        }
        add(G.tube(points,.038,64,7), ['#f4a212','#ffcf42','#ffdc62','#e99012'][i%4]);
      }
      // Crisp guanciale with a visible band of fat.
      around(12, (a,i) => {
        const r = [.61,.31,.49,.67,.38][i%5];
        const x = r*Math.sin(a), z = r*Math.cos(a), y = .736-.68*r;
        const rot = [Math.cos(a)*.45, a+.55*i, -.22];
        add(G.box(.188,.105,.112), '#962c13', [x,y,z], rot, 1, '#cd4b21');
        add(G.box(.17,.026,.048), '#ffad70', [x,y+.05,z], rot);
      });
      for (let i=0; i<92; i++) {
        const a = random()*2*pi, r = .62*Math.sqrt(random());
        const pos = [r*Math.sin(a),Math.min(.596,.727-.675*r),r*Math.cos(a)];
        if (i%3 === 0) ball('#322016',pos,.023);
        else add(G.box(.089,.018,.023), '#fffbe3', pos, [.18,a*2,.2]);
      }
      break;
    }
    case 'tbilisi': {
      // Alternating pleats twist towards the pinched top.
      const dough = G.lathe([[0,-.53],[.53,-.52],[.87,-.32],[.91,-.12],[.79,.13],[.47,.34],[.21,.57],[.255,.85],[.01,.87]],32);
      const p = dough.attributes.position;
      for(let i=0;i<p.count;i++) {
        const y=p.getY(i), a=Math.atan2(p.getX(i),p.getZ(i))+y*.43;
        // Irregular folds and a leaning knot make the rotation readable.
        const r = Math.hypot(p.getX(i),p.getZ(i)) * (Math.floor(i/9)%2 ? .84 : 1)
          * (1 + .08*Math.sin(3*a) + .05*Math.cos(5*a));
        p.setXYZ(i,r*Math.sin(a) + .19*Math.max(0,y)**2,y,r*Math.cos(a));
      }
      add(dough,'#cc833f',null,null,1,'#fff4ca');
      add(G.torus(.207,.047),'#eab66b',[.07,.6,0],[pi/2,0,0]);
      // Coarsely cracked black pepper on the pleats.
      for (let i=0;i<22;i++) {
        const j = (2*Math.floor(random()*16))*9 + 4;
        const v = new THREE.Vector3().fromBufferAttribute(p,j);
        v.lerp(new THREE.Vector3().fromBufferAttribute(p,j+1),random());
        ball('#653d23',v.toArray(),[.018,.017,.023]);
      }
      break;
    }
    case 'santiago': {
      // Deep green wine bottle with a red foil capsule and Andes label.
      add(G.lathe([[0,-1.18],[.372,-1.18],[.418,-1.12],[.418,.21],
        [.397,.35],[.32,.46],[.163,.59],[.15,1.21],[0,1.21]],24),
        '#112624',null,null,1,'#285138');
      disc('#a11730',1.031,.164,.44);
      disc('#800b2a',1.192,.187,.103);
      rim(gold,.856,.164,.019);
      rim(gold,1.244,.162,.015);
      disc('#f6e1b7',-.428,.423,.854);
      for(const y of [-.805,-.052]) rim('#bd831e',y,.423,.014);
      add(G.extrude([[-.28,-.14],[-.09,.117],[0,.009],[.106,.19],[.286,-.14]],.017),
        '#802135',[0,-.38,.427]);
      add(G.extrude([[.04,.083],[.106,.19],[.174,.073],[.12,.091],[.087,.066]],.019),
        '#fffdf2',[0,-.38,.439]);
      add(G.cyl(.064,.064,.025,16),gold,[-.192,-.232,.427],[pi/2,0,0]);
      add(G.box(.368,.039,.014),'#872438',[0,-.641,.427]);
      add(G.box(.204,.027,.015),gold,[0,-.71,.427]);
      for (const a of [-.82,2.4]) {
        add(G.tube([[.416,.01],[.416,.265],[.38,.369],[.302,.468],[.153,.604],
          [.15,.765]].map(([r,y])=>[r*Math.sin(a),y,r*Math.cos(a)]),.018),'#90ba86');
      }
      break;
    }
    case 'lima': {
      disc('#058596',-.15,.98,.61,.45);
      rim('#74efe3',.08,.936,.042);
      rim(white,.165,.952,.045);
      disc('#ffe4a8',.16,.92,.046);
      for(let i=0;i<32;i++) {
        const a=i*2.4, r=.77*Math.sqrt(i/32);
        add(G.box(.215,.195,.213),i%5 ? i%2 ? '#fff5dc' : '#ffc9ad' : '#ff8115',
          [r*Math.sin(a),.28-r*.06,r*Math.cos(a)],[.3,a,.26]);
      }
      for(const x of [-.48,.05,.43]) add(G.torus(.28,.029,5,14,pi),'#ac2475',[x,.28,x+.03],[.48,.6,x]);
      for(const x of [-.39,.33]) herb(x,.42,.16);
      add(G.cyl(.36,.36,.16,20,1,false,-pi/2,pi).rotateX(-pi/2),'#6eb71e',[.39,.36,-.44]);
      add(G.cyl(.305,.305,.02,20,1,false,-pi/2,pi).rotateX(-pi/2),'#deef76',[.39,.36,-.35]);
      break;
    }
  }
  return b.build();
}

// Keep the same framing for every angle, including the tips of the croissant.
export function turntable() {
  const renderer = new THREE.WebGLRenderer({ alpha:true, antialias:true });
  const size = 160, frames = 24;
  renderer.setSize(size*2,size*2);
  const scene = new THREE.Scene();
  const key = new THREE.DirectionalLight(0xfff3dd,2.1);
  key.position.set(-3,6,4);
  const back = new THREE.DirectionalLight(0xffdfb8,1.6);
  back.position.set(2,3,-3);
  scene.add(key,back,new THREE.HemisphereLight(0xfffffe,0xffcfbe,1.65));
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.1,30);
  const canvas = document.createElement('canvas');
  canvas.width = size*frames;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  return id => {
    const item = model(id);
    const pivot = new THREE.Group();
    scene.add(pivot);
    pivot.add(item);
    const bounds = new THREE.Box3().setFromObject(item);
    item.position.copy(bounds.getCenter(new THREE.Vector3())).negate();
    const elevation = { geneve:1, amsterdam:.73, berlin:1.11, belgrade:.86, rio:.45, paris:.98, rome:.95, mexico:1.04, barcelona:.8, lima:.69, buenosaires:.92, london:.26, santiago:.13 }[id] ?? .55;
    camera.position.set(0,10*Math.sin(elevation),10*Math.cos(elevation));
    camera.lookAt(0,0,0);
    camera.updateMatrixWorld();
    const start = {geneve:-.5, amsterdam:.74, berlin:-.11, belgrade:.55, buenosaires:-.4, rome:-.36, paris:-.91}[id] ?? 0;
    const rotate = i => {
      pivot.rotation.y = start + 2*pi*i/frames;
      pivot.updateMatrixWorld();
    };
    let extent = 0;
    const point = new THREE.Vector3();
    for (let i=0;i<frames;i++) {
      rotate(i);
      item.traverse(mesh => {
        if (!mesh.isMesh) return;
        const pos = mesh.geometry.attributes.position;
        for (let j=0;j<pos.count;j++) {
          point.fromBufferAttribute(pos,j).applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
          extent = Math.max(extent,Math.abs(point.x),Math.abs(point.y));
        }
      });
    }
    camera.zoom = .94/extent;
    camera.updateProjectionMatrix();
    ctx.clearRect(0,0,canvas.width,canvas.height);
    for (let i=0;i<frames;i++) {
      rotate(i);
      renderer.render(scene,camera);
      ctx.drawImage(renderer.domElement,i*size,0,size,size);
    }
    scene.remove(pivot);
    item.traverse(o=>o.geometry?.dispose());
    return canvas.toDataURL('image/webp',.93).split(',')[1];
  };
}
