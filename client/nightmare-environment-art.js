(()=>{'use strict';

const base=new URL('./environment-art/',document.currentScript.src);
const USE={"shared.fence.wood.h.01":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":8,"y":8,"w":90,"h":38},"worldW":45,"worldH":19,"anchor":{"x":0.5,"y":0.8}},"shared.fence.wood.h.02":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":106,"y":8,"w":180,"h":42},"worldW":90,"worldH":21,"anchor":{"x":0.5,"y":0.8}},"shared.fence.wood.v.01":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":294,"y":8,"w":22,"h":90},"worldW":11,"worldH":45,"anchor":{"x":0.5,"y":0.5}},"shared.fence.wood.v.02":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":324,"y":8,"w":26,"h":120},"worldW":13,"worldH":60,"anchor":{"x":0.5,"y":0.5}},"shared.hedge.h.01":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":358,"y":8,"w":74,"h":42},"worldW":37,"worldH":21,"anchor":{"x":0.5,"y":0.8}},"shared.hedge.h.02":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":8,"y":136,"w":122,"h":48},"worldW":61,"worldH":24,"anchor":{"x":0.5,"y":0.8}},"shared.hedge.v.01":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":138,"y":136,"w":58,"h":84},"worldW":29,"worldH":42,"anchor":{"x":0.5,"y":0.8}},"shared.hedge.v.02":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":204,"y":136,"w":58,"h":128},"worldW":29,"worldH":64,"anchor":{"x":0.5,"y":0.5}},"alien.residue.h.01":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":270,"y":136,"w":76,"h":32},"worldW":38,"worldH":16,"anchor":{"x":0.5,"y":0.5}},"alien.residue.v.01":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":354,"y":136,"w":32,"h":76},"worldW":16,"worldH":38,"anchor":{"x":0.5,"y":0.5}},"shared.stone.01":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":520,"y":8,"w":62,"h":44},"worldW":31,"worldH":22,"anchor":{"x":0.5,"y":0.83}},"shared.stone.02":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":590,"y":8,"w":48,"h":38},"worldW":24,"worldH":19,"anchor":{"x":0.5,"y":0.83}},"shared.stone.03":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":646,"y":8,"w":50,"h":40},"worldW":25,"worldH":20,"anchor":{"x":0.5,"y":0.83}},"shared.sandbox.01":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":704,"y":8,"w":136,"h":80},"worldW":68,"worldH":40,"anchor":{"x":0.5,"y":0.9}},"shared.swing.01":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":848,"y":8,"w":92,"h":78},"worldW":46,"worldH":39,"anchor":{"x":0.5,"y":0.88}},"shared.tree.birch":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":520,"y":96,"w":116,"h":126},"worldW":58,"worldH":63,"anchor":{"x":0.5,"y":0.91}},"shared.tree.linden":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":644,"y":96,"w":116,"h":124},"worldW":58,"worldH":62,"anchor":{"x":0.5,"y":0.91}},"shared.tree.alder":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":768,"y":96,"w":122,"h":118},"worldW":61,"worldH":59,"anchor":{"x":0.5,"y":0.91}},"shared.tree.oak":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":520,"y":230,"w":126,"h":130},"worldW":63,"worldH":65,"anchor":{"x":0.5,"y":0.91}},"shared.roof.slate-violet":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":8,"y":376,"w":168,"h":84},"worldW":84,"worldH":42},"shared.roof.slate-green":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":184,"y":376,"w":168,"h":84},"worldW":84,"worldH":42},"shared.facade.wood-mauve":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":8,"y":468,"w":168,"h":84},"worldW":84,"worldH":42},"shared.facade.sage-masonry":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":184,"y":468,"w":168,"h":84},"worldW":84,"worldH":42},"shared.window.narrow":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":360,"y":468,"w":74,"h":80},"worldW":37,"worldH":40},"shared.window.wide":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":8,"y":560,"w":104,"h":72},"worldW":52,"worldH":36},"shared.portal.south.open":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":120,"y":560,"w":108,"h":122},"worldW":54,"worldH":61},"shared.portal.south.closed":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":236,"y":560,"w":108,"h":122},"worldW":54,"worldH":61},"shared.portal.north":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":352,"y":560,"w":108,"h":32},"worldW":54,"worldH":16},"shared.threshold.h":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":8,"y":690,"w":108,"h":24},"worldW":54,"worldH":12},"shared.threshold.v":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":124,"y":690,"w":24,"h":108},"worldW":12,"worldH":54},"shared.ground.asphalt":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":520,"y":376,"w":96,"h":96},"worldW":48,"worldH":48},"shared.ground.pavers":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":624,"y":376,"w":96,"h":96},"worldW":48,"worldH":48},"shared.ground.lawn":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":728,"y":376,"w":96,"h":96},"worldW":48,"worldH":48},"shared.ground.soil":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":832,"y":376,"w":96,"h":96},"worldW":48,"worldH":48},"shared.curb.h.01":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":936,"y":376,"w":64,"h":16},"worldW":32,"worldH":8},"shared.curb.h.02":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":520,"y":480,"w":112,"h":16},"worldW":56,"worldH":8},"shared.curb.v.01":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":640,"y":480,"w":16,"h":64},"worldW":8,"worldH":32},"shared.curb.v.02":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":664,"y":480,"w":16,"h":112},"worldW":8,"worldH":56},"shared.curb.corner.se":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":688,"y":480,"w":48,"h":48},"worldW":24,"worldH":24},"shared.curb.corner.sw":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":744,"y":480,"w":48,"h":48},"worldW":24,"worldH":24},"shared.curb.corner.ne":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":800,"y":480,"w":48,"h":48},"worldW":24,"worldH":24},"shared.curb.corner.nw":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":856,"y":480,"w":48,"h":48},"worldW":24,"worldH":24},"shared.curb.end.h":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":912,"y":480,"w":48,"h":14},"worldW":24,"worldH":7},"shared.curb.end.v":{"page":"nightmare-environment-combined-01-04.png","rect":{"x":968,"y":480,"w":14,"h":48},"worldW":7,"worldH":24},"school.floor.classA":{"page":"nightmare-school-combined-05-06.png","rect":{"x":8,"y":8,"w":136,"h":136},"worldW":68,"worldH":68},"school.floor.classB":{"page":"nightmare-school-combined-05-06.png","rect":{"x":152,"y":8,"w":136,"h":136},"worldW":68,"worldH":68},"school.floor.library":{"page":"nightmare-school-combined-05-06.png","rect":{"x":296,"y":8,"w":136,"h":136},"worldW":68,"worldH":68},"school.floor.canteen":{"page":"nightmare-school-combined-05-06.png","rect":{"x":8,"y":152,"w":136,"h":136},"worldW":68,"worldH":68},"school.floor.corridor":{"page":"nightmare-school-combined-05-06.png","rect":{"x":152,"y":152,"w":148,"h":148},"worldW":74,"worldH":74},"school.floor.hall":{"page":"nightmare-school-combined-05-06.png","rect":{"x":308,"y":152,"w":144,"h":144},"worldW":72,"worldH":72},"school.wall.h.01":{"page":"nightmare-school-combined-05-06.png","rect":{"x":8,"y":308,"w":68,"h":20},"worldW":34,"worldH":10},"school.wall.h.02":{"page":"nightmare-school-combined-05-06.png","rect":{"x":84,"y":308,"w":108,"h":20},"worldW":54,"worldH":10},"school.wall.v.01":{"page":"nightmare-school-combined-05-06.png","rect":{"x":200,"y":308,"w":20,"h":68},"worldW":10,"worldH":34},"school.wall.v.02":{"page":"nightmare-school-combined-05-06.png","rect":{"x":228,"y":308,"w":20,"h":108},"worldW":10,"worldH":54},"school.wall.corner.se":{"page":"nightmare-school-combined-05-06.png","rect":{"x":256,"y":308,"w":56,"h":56},"worldW":28,"worldH":28},"school.wall.corner.sw":{"page":"nightmare-school-combined-05-06.png","rect":{"x":320,"y":308,"w":56,"h":56},"worldW":28,"worldH":28},"school.wall.corner.ne":{"page":"nightmare-school-combined-05-06.png","rect":{"x":384,"y":308,"w":56,"h":56},"worldW":28,"worldH":28},"school.wall.corner.nw":{"page":"nightmare-school-combined-05-06.png","rect":{"x":448,"y":308,"w":56,"h":56},"worldW":28,"worldH":28},"school.threshold.h":{"page":"nightmare-school-combined-05-06.png","rect":{"x":8,"y":424,"w":144,"h":18},"worldW":72,"worldH":9},"school.threshold.v":{"page":"nightmare-school-combined-05-06.png","rect":{"x":160,"y":424,"w":18,"h":144},"worldW":9,"worldH":72},"school.chalkboard.01":{"page":"nightmare-school-combined-05-06.png","rect":{"x":520,"y":8,"w":236,"h":32},"worldW":118,"worldH":16},"school.chalkboard.02":{"page":"nightmare-school-combined-05-06.png","rect":{"x":764,"y":8,"w":240,"h":32},"worldW":120,"worldH":16},"school.teacherDesk.01":{"page":"nightmare-school-combined-05-06.png","rect":{"x":520,"y":48,"w":172,"h":66},"worldW":86,"worldH":33},"school.teacherDesk.02":{"page":"nightmare-school-combined-05-06.png","rect":{"x":700,"y":48,"w":172,"h":66},"worldW":86,"worldH":33},"school.desk.01":{"page":"nightmare-school-combined-05-06.png","rect":{"x":880,"y":48,"w":80,"h":46},"worldW":40,"worldH":23},"school.desk.02":{"page":"nightmare-school-combined-05-06.png","rect":{"x":520,"y":122,"w":80,"h":46},"worldW":40,"worldH":23},"school.desk.03":{"page":"nightmare-school-combined-05-06.png","rect":{"x":608,"y":122,"w":80,"h":46},"worldW":40,"worldH":23},"school.shelves.01":{"page":"nightmare-school-combined-05-06.png","rect":{"x":696,"y":122,"w":194,"h":42},"worldW":97,"worldH":21},"school.shelves.02":{"page":"nightmare-school-combined-05-06.png","rect":{"x":520,"y":176,"w":224,"h":42},"worldW":112,"worldH":21},"school.readingTable.01":{"page":"nightmare-school-combined-05-06.png","rect":{"x":752,"y":176,"w":160,"h":60},"worldW":80,"worldH":30},"school.counter.01":{"page":"nightmare-school-combined-05-06.png","rect":{"x":520,"y":244,"w":310,"h":46},"worldW":155,"worldH":23},"school.lunch.01":{"page":"nightmare-school-combined-05-06.png","rect":{"x":838,"y":244,"w":68,"h":48},"worldW":34,"worldH":24},"school.lunch.02":{"page":"nightmare-school-combined-05-06.png","rect":{"x":914,"y":244,"w":68,"h":48},"worldW":34,"worldH":24},"school.bench.01":{"page":"nightmare-school-combined-05-06.png","rect":{"x":520,"y":300,"w":70,"h":40},"worldW":35,"worldH":20},"school.bench.02":{"page":"nightmare-school-combined-05-06.png","rect":{"x":598,"y":300,"w":70,"h":40},"worldW":35,"worldH":20},"school.stage.01":{"page":"nightmare-school-combined-05-06.png","rect":{"x":520,"y":348,"w":450,"h":50},"worldW":225,"worldH":25},"school.stage.02":{"page":"nightmare-school-combined-05-06.png","rect":{"x":520,"y":406,"w":450,"h":50},"worldW":225,"worldH":25},"school.light.h":{"page":"nightmare-school-combined-05-06.png","rect":{"x":520,"y":464,"w":92,"h":40},"worldW":46,"worldH":20},"school.light.v":{"page":"nightmare-school-combined-05-06.png","rect":{"x":620,"y":464,"w":40,"h":92},"worldW":20,"worldH":46},"school.label.backboard":{"page":"nightmare-school-combined-05-06.png","rect":{"x":668,"y":464,"w":216,"h":50},"worldW":108,"worldH":25},"bone.street-lamp.01":{"page":"cemetery-focus.png","rect":{"x":8,"y":8,"w":34,"h":64},"worldW":17,"worldH":32},"bone.street-lamp.02":{"page":"cemetery-focus.png","rect":{"x":50,"y":8,"w":34,"h":62},"worldW":17,"worldH":31},"bone.street-lamp.03":{"page":"cemetery-focus.png","rect":{"x":92,"y":8,"w":44,"h":68},"worldW":22,"worldH":34},"bone.grave.01":{"page":"cemetery-focus.png","rect":{"x":144,"y":8,"w":56,"h":82},"worldW":28,"worldH":41},"bone.grave.02":{"page":"cemetery-focus.png","rect":{"x":208,"y":8,"w":54,"h":88},"worldW":27,"worldH":44},"bone.grave.03":{"page":"cemetery-focus.png","rect":{"x":270,"y":8,"w":70,"h":82},"worldW":35,"worldH":41},"bone.grave.04":{"page":"cemetery-focus.png","rect":{"x":348,"y":8,"w":62,"h":78},"worldW":31,"worldH":39},"bone.lamp-glow.01":{"page":"cemetery-focus.png","rect":{"x":8,"y":104,"w":160,"h":88},"worldW":80,"worldH":44},"bone.lamp-glow.02":{"page":"cemetery-focus.png","rect":{"x":176,"y":104,"w":160,"h":88},"worldW":80,"worldH":44},"spider.web.left.01":{"page":"night-themes-08.png","rect":{"x":8,"y":8,"w":100,"h":96},"worldW":50,"worldH":48},"spider.web.right.01":{"page":"night-themes-08.png","rect":{"x":116,"y":8,"w":100,"h":96},"worldW":50,"worldH":48},"bat.moon.01":{"page":"night-themes-08.png","rect":{"x":224,"y":8,"w":60,"h":54},"worldW":30,"worldH":27},"bat.moon.02":{"page":"night-themes-08.png","rect":{"x":292,"y":8,"w":60,"h":48},"worldW":30,"worldH":24},"bone.flake.01":{"page":"night-themes-08.png","rect":{"x":360,"y":8,"w":16,"h":16},"worldW":8,"worldH":8},"bone.flake.02":{"page":"night-themes-08.png","rect":{"x":384,"y":8,"w":16,"h":16},"worldW":8,"worldH":8},"bone.flake.03":{"page":"night-themes-08.png","rect":{"x":408,"y":8,"w":16,"h":16},"worldW":8,"worldH":8},"alien.residue.h.02":{"page":"night-themes-08.png","rect":{"x":8,"y":112,"w":84,"h":40},"worldW":42,"worldH":20},"alien.residue.v.02":{"page":"night-themes-08.png","rect":{"x":100,"y":112,"w":36,"h":88},"worldW":18,"worldH":44},"alien.residue.compact":{"page":"night-themes-08.png","rect":{"x":144,"y":112,"w":58,"h":48},"worldW":29,"worldH":24},"alien.roof.saucer.01":{"page":"night-themes-08.png","rect":{"x":210,"y":112,"w":64,"h":36},"worldW":32,"worldH":18},"alien.roof.saucer.02":{"page":"night-themes-08.png","rect":{"x":282,"y":112,"w":66,"h":36},"worldW":33,"worldH":18},"alien.roof.halo.01":{"page":"night-themes-08.png","rect":{"x":356,"y":112,"w":92,"h":54},"worldW":46,"worldH":27}};
const firePage="snake-fire-room-09.png";
Object.assign(USE,{"snake.env.flame.01.01":{"page":"snake-fire-room-09.png","rect":{"x":8,"y":8,"w":64,"h":74},"worldW":32,"worldH":37,"anchor":{"x":0.5,"y":0.9}},"snake.env.flame.01.02":{"page":"snake-fire-room-09.png","rect":{"x":80,"y":8,"w":64,"h":74},"worldW":32,"worldH":37,"anchor":{"x":0.5,"y":0.9}},"snake.env.flame.01.03":{"page":"snake-fire-room-09.png","rect":{"x":152,"y":8,"w":64,"h":74},"worldW":32,"worldH":37,"anchor":{"x":0.5,"y":0.9}},"snake.env.flame.01.04":{"page":"snake-fire-room-09.png","rect":{"x":224,"y":8,"w":64,"h":74},"worldW":32,"worldH":37,"anchor":{"x":0.5,"y":0.9}},"snake.env.flame.01.05":{"page":"snake-fire-room-09.png","rect":{"x":296,"y":8,"w":64,"h":74},"worldW":32,"worldH":37,"anchor":{"x":0.5,"y":0.9}},"snake.env.flame.01.06":{"page":"snake-fire-room-09.png","rect":{"x":368,"y":8,"w":64,"h":74},"worldW":32,"worldH":37,"anchor":{"x":0.5,"y":0.9}},"snake.env.flame.01.07":{"page":"snake-fire-room-09.png","rect":{"x":440,"y":8,"w":64,"h":74},"worldW":32,"worldH":37,"anchor":{"x":0.5,"y":0.9}},"snake.env.flame.01.08":{"page":"snake-fire-room-09.png","rect":{"x":8,"y":90,"w":64,"h":74},"worldW":32,"worldH":37,"anchor":{"x":0.5,"y":0.9}},"snake.env.flame.02.01":{"page":"snake-fire-room-09.png","rect":{"x":80,"y":90,"w":64,"h":74},"worldW":32,"worldH":37,"anchor":{"x":0.5,"y":0.9}},"snake.env.flame.02.02":{"page":"snake-fire-room-09.png","rect":{"x":152,"y":90,"w":64,"h":74},"worldW":32,"worldH":37,"anchor":{"x":0.5,"y":0.9}},"snake.env.flame.02.03":{"page":"snake-fire-room-09.png","rect":{"x":224,"y":90,"w":64,"h":74},"worldW":32,"worldH":37,"anchor":{"x":0.5,"y":0.9}},"snake.env.flame.02.04":{"page":"snake-fire-room-09.png","rect":{"x":296,"y":90,"w":64,"h":74},"worldW":32,"worldH":37,"anchor":{"x":0.5,"y":0.9}},"snake.env.flame.02.05":{"page":"snake-fire-room-09.png","rect":{"x":368,"y":90,"w":64,"h":74},"worldW":32,"worldH":37,"anchor":{"x":0.5,"y":0.9}},"snake.env.flame.02.06":{"page":"snake-fire-room-09.png","rect":{"x":440,"y":90,"w":64,"h":74},"worldW":32,"worldH":37,"anchor":{"x":0.5,"y":0.9}},"snake.env.flame.02.07":{"page":"snake-fire-room-09.png","rect":{"x":8,"y":172,"w":64,"h":74},"worldW":32,"worldH":37,"anchor":{"x":0.5,"y":0.9}},"snake.env.flame.02.08":{"page":"snake-fire-room-09.png","rect":{"x":80,"y":172,"w":64,"h":74},"worldW":32,"worldH":37,"anchor":{"x":0.5,"y":0.9}},"snake.env.smoke.01.01":{"page":"snake-fire-room-09.png","rect":{"x":152,"y":172,"w":100,"h":66},"worldW":50,"worldH":33,"anchor":{"x":0.5,"y":0.5}},"snake.env.smoke.01.02":{"page":"snake-fire-room-09.png","rect":{"x":260,"y":172,"w":100,"h":66},"worldW":50,"worldH":33,"anchor":{"x":0.5,"y":0.5}},"snake.env.smoke.01.03":{"page":"snake-fire-room-09.png","rect":{"x":368,"y":172,"w":100,"h":66},"worldW":50,"worldH":33,"anchor":{"x":0.5,"y":0.5}},"snake.env.smoke.01.04":{"page":"snake-fire-room-09.png","rect":{"x":8,"y":254,"w":100,"h":66},"worldW":50,"worldH":33,"anchor":{"x":0.5,"y":0.5}},"snake.env.smoke.01.05":{"page":"snake-fire-room-09.png","rect":{"x":116,"y":254,"w":100,"h":66},"worldW":50,"worldH":33,"anchor":{"x":0.5,"y":0.5}},"snake.env.smoke.01.06":{"page":"snake-fire-room-09.png","rect":{"x":224,"y":254,"w":100,"h":66},"worldW":50,"worldH":33,"anchor":{"x":0.5,"y":0.5}},"snake.env.smoke.02.01":{"page":"snake-fire-room-09.png","rect":{"x":332,"y":254,"w":100,"h":66},"worldW":50,"worldH":33,"anchor":{"x":0.5,"y":0.5}},"snake.env.smoke.02.02":{"page":"snake-fire-room-09.png","rect":{"x":8,"y":328,"w":100,"h":66},"worldW":50,"worldH":33,"anchor":{"x":0.5,"y":0.5}},"snake.env.smoke.02.03":{"page":"snake-fire-room-09.png","rect":{"x":116,"y":328,"w":100,"h":66},"worldW":50,"worldH":33,"anchor":{"x":0.5,"y":0.5}},"snake.env.smoke.02.04":{"page":"snake-fire-room-09.png","rect":{"x":224,"y":328,"w":100,"h":66},"worldW":50,"worldH":33,"anchor":{"x":0.5,"y":0.5}},"snake.env.smoke.02.05":{"page":"snake-fire-room-09.png","rect":{"x":332,"y":328,"w":100,"h":66},"worldW":50,"worldH":33,"anchor":{"x":0.5,"y":0.5}},"snake.env.smoke.02.06":{"page":"snake-fire-room-09.png","rect":{"x":8,"y":402,"w":100,"h":66},"worldW":50,"worldH":33,"anchor":{"x":0.5,"y":0.5}},"snake.env.spark.01":{"page":"snake-fire-room-09.png","rect":{"x":116,"y":402,"w":14,"h":14},"worldW":7,"worldH":7,"anchor":{"x":0.5,"y":0.5}},"snake.env.spark.02":{"page":"snake-fire-room-09.png","rect":{"x":138,"y":402,"w":14,"h":14},"worldW":7,"worldH":7,"anchor":{"x":0.5,"y":0.5}},"snake.env.spark.03":{"page":"snake-fire-room-09.png","rect":{"x":160,"y":402,"w":14,"h":14},"worldW":7,"worldH":7,"anchor":{"x":0.5,"y":0.5}},"snake.env.spark.04":{"page":"snake-fire-room-09.png","rect":{"x":182,"y":402,"w":14,"h":14},"worldW":7,"worldH":7,"anchor":{"x":0.5,"y":0.5}},"snake.env.scorch.01":{"page":"snake-fire-room-09.png","rect":{"x":204,"y":402,"w":184,"h":42},"worldW":92,"worldH":21,"anchor":{"x":0.5,"y":0.5}},"snake.env.scorch.02":{"page":"snake-fire-room-09.png","rect":{"x":8,"y":476,"w":200,"h":48},"worldW":100,"worldH":24,"anchor":{"x":0.5,"y":0.5}}});
Object.assign(USE,{"shared.room.sofa.01":{"page":"city-rooms-and-gardens-10.png","rect":{"x":8,"y":8,"w":78,"h":46},"worldW":39,"worldH":23},"shared.room.sofa.02":{"page":"city-rooms-and-gardens-10.png","rect":{"x":94,"y":8,"w":78,"h":46},"worldW":39,"worldH":23},"shared.room.bookcase":{"page":"city-rooms-and-gardens-10.png","rect":{"x":180,"y":8,"w":78,"h":48},"worldW":39,"worldH":24},"shared.room.table":{"page":"city-rooms-and-gardens-10.png","rect":{"x":266,"y":8,"w":68,"h":54},"worldW":34,"worldH":27},"shared.room.wardrobe.v.01":{"page":"city-rooms-and-gardens-10.png","rect":{"x":342,"y":8,"w":44,"h":92},"worldW":22,"worldH":46},"shared.room.wardrobe.v.02":{"page":"city-rooms-and-gardens-10.png","rect":{"x":394,"y":8,"w":44,"h":92},"worldW":22,"worldH":46},"shared.room.bench.v":{"page":"city-rooms-and-gardens-10.png","rect":{"x":446,"y":8,"w":44,"h":90},"worldW":22,"worldH":45},"shared.room.bed":{"page":"city-rooms-and-gardens-10.png","rect":{"x":8,"y":108,"w":70,"h":50},"worldW":35,"worldH":25},"shared.room.floor.dark":{"page":"city-rooms-and-gardens-10.png","rect":{"x":86,"y":108,"w":100,"h":100},"worldW":50,"worldH":50},"shared.room.floor.light":{"page":"city-rooms-and-gardens-10.png","rect":{"x":194,"y":108,"w":100,"h":100},"worldW":50,"worldH":50},"shared.room.rug.red":{"page":"city-rooms-and-gardens-10.png","rect":{"x":302,"y":108,"w":124,"h":70},"worldW":62,"worldH":35},"shared.room.rug.green":{"page":"city-rooms-and-gardens-10.png","rect":{"x":8,"y":216,"w":124,"h":70},"worldW":62,"worldH":35},"shared.room.wall.h":{"page":"city-rooms-and-gardens-10.png","rect":{"x":140,"y":216,"w":98,"h":18},"worldW":49,"worldH":9},"shared.room.wall.v":{"page":"city-rooms-and-gardens-10.png","rect":{"x":246,"y":216,"w":18,"h":98},"worldW":9,"worldH":49},"shared.garden.grass.01":{"page":"city-rooms-and-gardens-10.png","rect":{"x":272,"y":216,"w":56,"h":28},"worldW":28,"worldH":14},"shared.garden.grass.02":{"page":"city-rooms-and-gardens-10.png","rect":{"x":336,"y":216,"w":56,"h":28},"worldW":28,"worldH":14},"shared.garden.grass.03":{"page":"city-rooms-and-gardens-10.png","rect":{"x":400,"y":216,"w":56,"h":28},"worldW":28,"worldH":14},"shared.garden.grass.04":{"page":"city-rooms-and-gardens-10.png","rect":{"x":8,"y":322,"w":56,"h":28},"worldW":28,"worldH":14},"shared.garden.bedside.h.01":{"page":"city-rooms-and-gardens-10.png","rect":{"x":72,"y":322,"w":92,"h":16},"worldW":46,"worldH":8},"shared.garden.bedside.h.02":{"page":"city-rooms-and-gardens-10.png","rect":{"x":172,"y":322,"w":92,"h":16},"worldW":46,"worldH":8},"shared.garden.planter.h.01":{"page":"city-rooms-and-gardens-10.png","rect":{"x":272,"y":322,"w":160,"h":58},"worldW":80,"worldH":29},"shared.garden.planter.h.02":{"page":"city-rooms-and-gardens-10.png","rect":{"x":8,"y":388,"w":160,"h":58},"worldW":80,"worldH":29},"shared.garden.bedside.v.01":{"page":"city-rooms-and-gardens-10.png","rect":{"x":176,"y":388,"w":16,"h":92},"worldW":8,"worldH":46},"shared.garden.bedside.v.02":{"page":"city-rooms-and-gardens-10.png","rect":{"x":200,"y":388,"w":16,"h":92},"worldW":8,"worldH":46},"shared.garden.planter.v.01":{"page":"city-rooms-and-gardens-10.png","rect":{"x":224,"y":388,"w":58,"h":160},"worldW":29,"worldH":80},"shared.garden.planter.v.02":{"page":"city-rooms-and-gardens-10.png","rect":{"x":290,"y":388,"w":58,"h":160},"worldW":29,"worldH":80}});
const townPage="holiday-town-decor-11.png",townEntryPage="holiday-town-entries-11.png";
Object.assign(USE,{"town.barrier.wall.h.01":{"page":"holiday-town-decor-11.png","rect":{"x":8,"y":8,"w":118,"h":34},"worldW":59,"worldH":17},"town.barrier.wall.v.01":{"page":"holiday-town-decor-11.png","rect":{"x":134,"y":8,"w":34,"h":118},"worldW":17,"worldH":59},"town.barrier.wall.h.02":{"page":"holiday-town-decor-11.png","rect":{"x":176,"y":8,"w":118,"h":34},"worldW":59,"worldH":17},"town.barrier.wall.v.02":{"page":"holiday-town-decor-11.png","rect":{"x":302,"y":8,"w":34,"h":118},"worldW":17,"worldH":59},"town.barrier.hedge.h.01":{"page":"holiday-town-decor-11.png","rect":{"x":344,"y":8,"w":118,"h":34},"worldW":59,"worldH":17},"town.barrier.hedge.v.01":{"page":"holiday-town-decor-11.png","rect":{"x":470,"y":8,"w":34,"h":118},"worldW":17,"worldH":59},"town.barrier.hedge.h.02":{"page":"holiday-town-decor-11.png","rect":{"x":8,"y":134,"w":118,"h":34},"worldW":59,"worldH":17},"town.barrier.hedge.v.02":{"page":"holiday-town-decor-11.png","rect":{"x":134,"y":134,"w":34,"h":118},"worldW":17,"worldH":59},"town.river.tile":{"page":"holiday-town-decor-11.png","rect":{"x":176,"y":134,"w":124,"h":120},"worldW":62,"worldH":60},"town.bank.h":{"page":"holiday-town-decor-11.png","rect":{"x":308,"y":134,"w":138,"h":38},"worldW":69,"worldH":19},"town.bank.v":{"page":"holiday-town-decor-11.png","rect":{"x":454,"y":134,"w":38,"h":138},"worldW":19,"worldH":69},"town.bridge.v":{"page":"holiday-town-decor-11.png","rect":{"x":8,"y":280,"w":188,"h":236},"worldW":94,"worldH":118},"town.bridge.h":{"page":"holiday-town-decor-11.png","rect":{"x":204,"y":280,"w":236,"h":188},"worldW":118,"worldH":94},"town.rink.tile":{"page":"holiday-town-decor-11.png","rect":{"x":8,"y":524,"w":110,"h":110},"worldW":55,"worldH":55},"town.road.3.h":{"page":"holiday-town-decor-11.png","rect":{"x":126,"y":524,"w":64,"h":24},"worldW":32,"worldH":12},"town.road.3.v":{"page":"holiday-town-decor-11.png","rect":{"x":198,"y":524,"w":24,"h":64},"worldW":12,"worldH":32},"town.road.3.ne":{"page":"holiday-town-decor-11.png","rect":{"x":230,"y":524,"w":64,"h":44},"worldW":32,"worldH":22},"town.road.3.se":{"page":"holiday-town-decor-11.png","rect":{"x":302,"y":524,"w":64,"h":44},"worldW":32,"worldH":22},"town.road.4.h":{"page":"holiday-town-decor-11.png","rect":{"x":374,"y":524,"w":48,"h":12},"worldW":24,"worldH":6},"town.road.4.v":{"page":"holiday-town-decor-11.png","rect":{"x":430,"y":524,"w":12,"h":48},"worldW":6,"worldH":24},"town.road.4.ne":{"page":"holiday-town-decor-11.png","rect":{"x":450,"y":524,"w":48,"h":32},"worldW":24,"worldH":16},"town.road.4.se":{"page":"holiday-town-decor-11.png","rect":{"x":8,"y":642,"w":48,"h":32},"worldW":24,"worldH":16},"town.road.5.h":{"page":"holiday-town-decor-11.png","rect":{"x":64,"y":642,"w":76,"h":20},"worldW":38,"worldH":10},"town.road.5.v":{"page":"holiday-town-decor-11.png","rect":{"x":148,"y":642,"w":20,"h":76},"worldW":10,"worldH":38},"town.road.5.ne":{"page":"holiday-town-decor-11.png","rect":{"x":176,"y":642,"w":76,"h":52},"worldW":38,"worldH":26},"town.road.5.se":{"page":"holiday-town-decor-11.png","rect":{"x":260,"y":642,"w":76,"h":52},"worldW":38,"worldH":26},"town.snow.tile.01":{"page":"holiday-town-decor-11.png","rect":{"x":344,"y":642,"w":126,"h":126},"worldW":63,"worldH":63},"town.snow.tile.02":{"page":"holiday-town-decor-11.png","rect":{"x":8,"y":776,"w":118,"h":118},"worldW":59,"worldH":59},"town.plaza.tile":{"page":"holiday-town-decor-11.png","rect":{"x":134,"y":776,"w":112,"h":104},"worldW":56,"worldH":52},"town.snow.track.h":{"page":"holiday-town-decor-11.png","rect":{"x":254,"y":776,"w":100,"h":38},"worldW":50,"worldH":19},"town.snow.track.v":{"page":"holiday-town-decor-11.png","rect":{"x":362,"y":776,"w":38,"h":100},"worldW":19,"worldH":50},"town.snow.scuff":{"page":"holiday-town-decor-11.png","rect":{"x":8,"y":902,"w":100,"h":50},"worldW":50,"worldH":25},"town.entry.front":{"page":"holiday-town-entries-11.png","rect":{"x":8,"y":8,"w":110,"h":112},"worldW":55,"worldH":56,"aperture":{"left":0.34545454545454546,"right":0.7636363636363637,"sourceCenterAlpha":0,"atlasVerifiedY":62}},"town.entry.threshold.h":{"page":"holiday-town-entries-11.png","rect":{"x":126,"y":8,"w":106,"h":22},"worldW":53,"worldH":11,"aperture":null},"town.entry.threshold.v":{"page":"holiday-town-entries-11.png","rect":{"x":240,"y":8,"w":22,"h":106},"worldW":11,"worldH":53,"aperture":null},"town.shadow.house":{"page":"holiday-town-entries-11.png","rect":{"x":270,"y":8,"w":224,"h":46},"worldW":112,"worldH":23,"aperture":null},"town.shadow.side":{"page":"holiday-town-entries-11.png","rect":{"x":8,"y":128,"w":64,"h":22},"worldW":32,"worldH":11,"aperture":null}});
const cityPages=["nightmare-environment-combined-01-04.png","cemetery-focus.png","city-rooms-and-gardens-10.png"], themePage="night-themes-08.png", schoolPage="nightmare-school-combined-05-06.png", resources={};
function request(file){
 if(resources[file])return resources[file];
 const im=new Image(); im.decoding='async';im.src=new URL(file,base).href;resources[file]=im;return im;
}
const ready=file=>{const i=request(file);return i.complete&&i.naturalWidth>0;};
const atlasById=USE, atlasImage=id=>resources[atlasById[id].page];
const focusCovered={lamp:new Map()},groundTile={},schoolTile={},patternCache=new WeakMap();
const aperture={l:24,r:84};
const cemetery=true,yard=false,architecture=false,ground=false,motifs=true,schoolProp=true;
function makeTile(id){
 const a=atlasById[id],r=a.rect,c=document.createElement('canvas'),g=c.getContext('2d');
 c.width=r.w;c.height=r.h;
 g.drawImage(atlasImage(id),r.x,r.y,r.w,r.h,0,0,r.w,r.h);return c;
}
function decal(g,id,x,y,w,h,opacity=1){
 const a=atlasById[id],r=a.rect;
 g.save();g.globalAlpha*=opacity;g.drawImage(atlasImage(id),r.x,r.y,r.w,r.h,x,y,w,h);g.restore();
}
const propPaint=decal;

const schoolHooks={
 floor(g,r){
  const id='school.floor.'+r.tone,src=schoolTile[id]||(schoolTile[id]=makeTile(id)),pat=g.createPattern(src,'repeat');
  if(!pat)return false;pat.setTransform?.(new DOMMatrix([.5,0,0,.5,0,0]));
  g.save();g.globalAlpha=.67;g.fillStyle=pat;g.fillRect(r.x,r.y,r.w,r.h);g.restore();
 },
 threshold(g,[x,y,w,h]){
  const id='school.threshold.'+(w>h?'h':'v');
  decal(g,id,x,y,w,h,.92);return true;
 },
 wall(g,x,y,w,h){
  const horiz=w>h,L=horiz?w:h;
  g.fillStyle='#584665';g.fillRect(x,y,w,h);
  for(let i=0;i<L;){
   const remain=L-i,len=Math.min(remain,remain>=82?54:30);
   const id='school.wall.'+(horiz?'h':'v')+'.'+(len>36?'02':'01');
   decal(g,id,x+(horiz?i:0),y+(horiz?0:i),horiz?len:w,horiz?h:len,.99);
   i+=len;
  }
  return true;
 },
 prop(g,{kind,x,y,w,h}){
  if(!schoolProp)return false;
  let id,top=y,hi=h;
  const n=((Math.floor(x/33)*11+Math.floor(y/29)*7)%3+3)%3;
  if(kind==='chalkboard'){id='school.chalkboard.0'+(w===118?1:2);top=y-3;hi=h+6;}
  if(kind==='teacherDesk'){id='school.teacherDesk.0'+(h>=25?1:2);hi=h+9;top=y-8;}
  if(kind==='desk'){id='school.desk.0'+(n+1);hi=h+8;top=y-6;}
  if(kind==='shelves'){id='school.shelves.0'+(w>105?2:1);hi=h+6;top=y-5;}
  if(kind==='readingTable'){id='school.readingTable.01';hi=h+7;top=y-6;}
  if(kind==='counter'){id='school.counter.01';hi=h+7;top=y-6;}
  if(kind==='lunch'){id='school.lunch.0'+(n%2+1);hi=h+6;top=y-5;}
  if(kind==='bench'){id='school.bench.0'+(n%2+1);hi=h+5;top=y-4;}
  if(kind==='stage'){id='school.stage.01';hi=h;top=y;}
  if(!id)return false;
  propPaint(g,id,x,top,w,hi,.96);return true;
 },
 sign(g,x,y,w,h){
  if(!schoolProp)return false;
  propPaint(g,'school.label.backboard',x,y,w,h,.87);return true;
 },
 light(g,x,y){
  if(!schoolProp)return false;
  const v=x===167||x===166;
  propPaint(g,'school.light.'+(v?'v':'h'),x-(v?34:59),y-(v?59:32),v?68:118,v?118:64,.83);
  return true;
 }
};
const hooks={
 web(g,x,y,flip,cam){
  if(!ready(themePage))return false;
  const dx=flip>0?x:x-50;
  if(dx>cam.x+cam.span||dx+50<cam.x||y>cam.y+cam.high||y+48<cam.y)return true;
  decal(g,'spider.web.'+(flip>0?'left':'right')+'.01',dx,y,50,48,.65);return true;
 },
 snow(g,x,y,s,i){
  if(!ready(themePage))return false;
  const a=s*2, n=i%3+1;decal(g,'bone.flake.0'+n,x-a*.5,y-a*.5,a,a,i%8===0?.78:.57);return true;
 },
 saucer(g,x,y,phase,t){
  if(!ready(themePage))return false;
  const lift=-4.13+Math.sin(t*3+phase)*1.77,n=Math.abs(Math.floor(phase*100))%2+1;
  decal(g,'alien.roof.halo.01',x-23,y-13,46,27,.6);
  decal(g,'alien.roof.saucer.0'+n,x-16,y+lift-9,32,18,.95);return true;
 },
 moon(g,x,y,ax,ay){
  if(!ready(themePage))return false;
  const n=Math.abs((ax*73)^(ay*523))%2+1;
  decal(g,'bat.moon.0'+n,x-15,y-13,30,26,.75);return true;
 },
 cover(g,{x,y,w,h,kind}){
   if(cemetery&&kind==='fence'){
    const v=h>w,id='shared.fence.wood.'+(v?'v':'h')+'.'+(Math.max(h,w)>53?'02':'01'),a=atlasById[id];
    if(v)decal(g,id,x+w*.5-a.worldW*.5,y,a.worldW,h,.97);
    else{const H=Math.min(21,Math.round(w*a.worldH/a.worldW));decal(g,id,x,y+h-H,w,H,.97);}
    return true;
   }
   if(cemetery&&kind==='hedge'){
    const v=h>w,id='shared.hedge.'+(v?'v':'h')+'.'+(h>52||!v&&w>43?'02':'01'),a=atlasById[id],dh=v?h:Math.round(a.worldH*w/a.worldW);
    decal(g,id,x,y+h-dh,w,dh,.98);return true;
   }
   if(architecture||ground)return false;
   if(yard||cemetery){
    const n=Math.abs(Math.imul(x|0,0x13b7)^Math.imul(y|0,0x77d9));
    let id;
    if(kind==='tree')id='shared.tree.'+['birch','linden','alder','oak'][n%4];
    if(kind==='rock')id='shared.stone.0'+(cemetery?(w>=29?1:w>=24?2:3):(1+n%3));
    if(kind==='sand')id='shared.sandbox.01';
    if(kind==='swing')id='shared.swing.01';
    if(!id)return false;
    const a=atlasById[id];let sw=w,sh=Math.min(a.worldH,h+8);
    if(kind==='tree'){sw=a.worldW;sh=a.worldH;decal(g,id,x+w/2-sw/2,y+h/2+8-sh*a.anchor.y,sw,sh,1);}
    else decal(g,id,x,y+h-sh,sw,sh,1);
    return true;
   }
   if(kind==='fence'){const id='shared.fence.wood.h.0'+(w>55?'2':'1'),a=atlasById[id],dh=Math.round(a.worldH*w/a.worldW);decal(g,id,x,y+h-dh,w,dh,1);return true;}
   if(kind==='hedge'){const id=h>w?'shared.hedge.v.01':'shared.hedge.h.0'+(w>43?'2':'1'),a=atlasById[id];
     let dh=h>w?h:Math.round(a.worldH*w/a.worldW);
     decal(g,id,x,y+h-dh,w,dh,1);return true;}
   return false;
 },
 residue(g,x,y){if(yard||architecture||ground)return false;const v=((Math.floor(x/91)+Math.floor(y/83))&1)!==0;
  const choices=['h.01','v.01','h.02','v.02','compact'];
  const k=Math.abs(Math.round(x*7)+Math.round(y*13))%5;
  const id='alien.residue.'+(ready(themePage)?choices[k]:(v?'v':'h')+'.01'),a=atlasById[id];
  decal(g,id,x-a.worldW/2,y-a.worldH/2,a.worldW,a.worldH,.74);return true;},
 ground(g,key,x,y,w,h){
  let pl=patternCache.get(g);if(!pl){pl={};patternCache.set(g,pl);}
  if(!pl[key]){const tile=groundTile[key]||(groundTile[key]=makeTile('shared.ground.'+key));pl[key]=g.createPattern(tile,'repeat');if(!pl[key])return;pl[key].setTransform?.(new DOMMatrix([.5,0,0,.5,0,0]));}
  g.save();g.globalAlpha={asphalt:.47,pavers:.50,lawn:.38,soil:.36}[key];g.fillStyle=pl[key];g.fillRect(x,y,w,h);g.restore();
 },
 curbs(g){
  // Keep the transit intersection and zebra strokes entirely free; visual only.
  const run=(dir,x,y,end)=>{
   const start=dir==='h'?x:y;
   for(let at=start;end-at>=32;){
    const len=end-at>=56?56:32,id='shared.curb.'+dir+'.'+(len===56?'02':'01');
    decal(g,id,dir==='h'?at:x,dir==='h'?y:at,dir==='h'?len:8,dir==='h'?8:len,.60);at+=len-1;
   }
  };
  for(const y of [207,275]){run('h',-180,y,117);run('h',244,y,536);}
  for(const x of [140,212]){run('v',x,-244,184);run('v',x,308,734);}
 },
 lamp(g,x,y){
  if(!cemetery)return false;
  const n=Math.abs((x*73)^(y*523))%3,id='bone.street-lamp.0'+(1+n);
  decal(g,'bone.lamp-glow.'+(n===1?'02':'01'),x-43,y-32,86,64,.68);
  focusCovered.lamp.set(x+','+y,{x,y,id});
  return true;
 },
 lampOverlay(g,cam,buildingAt){
  for(const {x,y,id} of focusCovered.lamp.values()){
   const a=atlasById[id];
   if(x<cam.x-16||x>cam.x+cam.span+16||y<cam.y-12||y>cam.y+cam.high+40)continue;
   if(buildingAt(x,y))continue;
   // Keep the dark iron in the night palette but don't bury the emissive glass under the world tint.
   const w=a.worldW*1.19,h=a.worldH*1.05;decal(g,id,x-w*.5,y+7-h,w,h,.92);
  }
 },
 grave(g,p){
  if(!cemetery)return false;
  const n=Math.abs((p.x*393)^(p.y*897))%4,id='bone.grave.0'+(1+n),a=atlasById[id];
  decal(g,id,p.x-a.worldW/2,p.y+18-a.worldH,a.worldW,a.worldH,.98);
  return true;
 },
 architecture(g,o){
   const {x,y,w,h}=o, by=y+h, hi=61, dw=o.doors.width, cx=o.doors.south, north=o.doors.north, lower=by-hi-9;
   if(dw!==54)return false;
   const green=[...o.c].reduce((a,b)=>a+b.charCodeAt(0),0)%2===0;
   // The canvas keeps the original rectangular roof/facade, coordinate masks and opening.
   decal(g,green?'shared.roof.slate-green':'shared.roof.slate-violet',x+2,y+2,w-4,lower-y,.95);
   g.fillStyle='#372e45';g.fillRect(x,lower,w,by-lower);
   decal(g,green?'shared.facade.sage-masonry':'shared.facade.wood-mauve',x+3,lower+3,w-6,by-lower-7,.95);
   g.fillStyle='#302c42';g.fillRect(x+1,lower+1,w-2,3);
   const left=cx-dw/2-(x+9),right=x+w-9-(cx+dw/2);
   if(left>=38){const k=Math.min(52,left-5);decal(g,'shared.window.wide',x+9+(left-k)/2-2,by-52,k+4,40,1);}
   if(right>=38){const k=Math.min(52,right-5);decal(g,'shared.window.wide',cx+dw/2+(right-k)/2-2,by-52,k+4,40,1);}
   if(left<38&&right<38)decal(g,'shared.window.narrow',x+(w-40)/2,lower-40,40,36,1);
   const hall=g.createLinearGradient(cx,by-hi,cx,by);hall.addColorStop(0,'#292239');hall.addColorStop(1,'#927781');
   g.fillStyle=hall;g.fillRect(cx-dw/2,by-hi,dw,hi);
   // Three-sliced frame: its alpha interior is mapped to the entire original 54-unit doorway.
   const r=atlasById['shared.portal.south.open'].rect,P=aperture,top=by-hi-3,H=hi+3,L=cx-dw/2,R=cx+dw/2;
   const aa=atlasImage('shared.portal.south.open');
   g.drawImage(aa,r.x,r.y,P.l,r.h,L-7,top,7,H);
   g.drawImage(aa,r.x+P.l,r.y,P.r-P.l,r.h,L,top,dw,H);
   g.drawImage(aa,r.x+P.r,r.y,r.w-P.r,r.h,R,top,7,H);
   decal(g,'shared.threshold.h',L,by-4,dw,12,1);
   decal(g,'shared.portal.north',north-dw/2,y-4,dw,16,1);
   return true;
 }
};


const looksForRoom={hall:0,living:1,books:0,work:0,tea:1,bed:0},roomTiles={},roomPatterns=new WeakMap();
function woodRoom(g,id,x,y,w,h,alpha){
 const p=roomPatterns.get(g)||Object.create(null);if(!roomPatterns.has(g))roomPatterns.set(g,p);
 if(!p[id]){
   const tx=roomTiles[id]||(roomTiles[id]=makeTile(id));p[id]=g.createPattern(tx,'repeat');
   if(!p[id])return false;p[id].setTransform?.(new DOMMatrix([.5,0,0,.5,0,0]));
 }
 g.save();g.globalAlpha*=alpha;g.fillStyle=p[id];g.fillRect(x,y,w,h);g.restore();return true;
}
function strips(g,id,x,y,w,h,horiz,opacity,L){
 const total=horiz?w:h,n=Math.max(1,Math.ceil(total/L)),unit=total/n;
 if(!(unit>0))return;
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
 for(let i=0;i<n;i++){
   const a=i*unit,pad=n>1?1:0;
   decal(g,id,horiz?x+a-pad:x,horiz?y:y+a-pad,horiz?unit+2*pad:w,horiz?h:unit+2*pad,opacity);
 }
 g.restore();
}
Object.assign(hooks,{
 roomFloor(g,o){
   const id='shared.room.floor.'+(looksForRoom[o.type]?'light':'dark');
   return woodRoom(g,id,o.x,o.y,o.w,o.h,.61);
 },
 roomRug(g,type,x,y,w,h){
   decal(g,'shared.room.rug.'+(type==='tea'||type==='work'?'green':'red'),x,y,w,h,.79);return true;
 },
 roomWall(g,p){
   const {x,y,w,h,kind}=p,dir=w>=h?'h':'v';
   if(kind==='south'){woodRoom(g,'shared.room.floor.dark',x,y+h-3,w,3,.48);strips(g,'shared.room.wall.h',x,y+h-3,w,3,true,.60,45);return true;}
   woodRoom(g,'shared.room.floor.dark',x,y,w,h,.91);
   strips(g,'shared.room.wall.'+dir,x,y,w,h,dir==='h',.99,45);return true;
 },
 roomFurniture(g,p,look){
   const {kind,x,y,w,h}=p,variant=(Math.round(x+y)&1)+1;
   let id;switch(kind){
    case 'sofa':id='sofa.0'+variant;break;
    case 'wardrobe':id='wardrobe.v.0'+variant;break;
    case 'bookcase':case 'table':case 'bed':id=kind;break;
    case 'bench':id='bench.v';break;
    default:return false;
   }
   const lift=['sofa','bookcase','wardrobe','table','bench'].includes(kind)?5:1;
   decal(g,'shared.room.'+id,x,y-lift,w,h+lift,.96);return true;
 },
 threshold(g,x,y,w){
   decal(g,'shared.threshold.h',x-w/2,y-7,w,14,.90);return true;
 },
 gardenSpot(g,x,y,w,n){
   decal(g,'shared.garden.grass.0'+(n%4+1),x-w/2,y-w*.26,w,w*.52,.64);return true;
 },
 gardenEdge(g,x,y,w,h){
   const id='shared.garden.bedside.';
   strips(g,id+'h.01',x,y+1,w,5,true,.9,42);
   strips(g,id+'h.02',x,y+h-6,w,5,true,.9,42);
   strips(g,id+'v.01',x+1,y+3,5,h-6,false,.9,42);
   strips(g,id+'v.02',x+w-6,y+3,5,h-6,false,.9,42);
   return true;
 },
 planter(g,o){
   const {x,y,w,h}=o,id='shared.garden.planter.'+(h>w?'v':'h')+'.0'+((x+y)&1?2:1);
   decal(g,id,x,y,w,h,.98);return true;
 }
});

let townRenderer;
function prepareTown(image){const byId=atlasById;
 const horizontalCrop={};
 for(const variant of ['01','02']){
   const a=byId['shared.fence.wood.h.'+variant],r=a.rect,part=document.createElement('canvas'),p=part.getContext('2d');part.width=r.w;part.height=r.h;
   p.drawImage(image,r.x,r.y,r.w,r.h,0,0,r.w,r.h);
   const b=p.getImageData(0,0,r.w,r.h).data;let lo=r.w,hi=0;
   for(let x=0;x<r.w;x++){let n=0;for(let y=0;y<r.h;y++)if(b[(y*r.w+x)*4+3]>150)n++;if(n>=3){lo=Math.min(lo,x);hi=Math.max(hi,x+1);}}
   if(hi<=lo)continue;horizontalCrop[variant]={x:r.x+lo+1,y:r.y,w:hi-lo-2,h:r.h};
 }
 return function allWood(g,o){
  if(o.kind!=='fence'&&o.kind!=='yard-fence')return false;
  const v=o.h>o.w,L=v?o.h:o.w,major=v?60:90,n=Math.max(1,Math.ceil(L/major)),span=L/n;
  g.save();
  // The boundary mask clips all scenery to the current run; it doesn't close a gate.
  const thick=v?Math.max(11,o.w):Math.max(15,o.h+5);
  g.beginPath();
  if(v)g.rect(o.x+o.w/2-thick/2,o.y,thick,o.h);
  else g.rect(o.x,o.y+o.h-thick,o.w,thick);
  g.clip();
  for(let j=0;j<n;j++){
   const dir=v?'v':'h',style=span>(v?48:54)?'02':'01',id='shared.fence.wood.'+dir+'.'+style,a=byId[id],r=v?a.rect:horizontalCrop[style];
   const mid=j*span,blend=n>1?(v?2:1.25):0;
   if(v)g.drawImage(image,r.x,r.y,r.w,r.h,o.x+o.w/2-thick/2,o.y+mid-blend,thick,span+blend*2);
   else g.drawImage(image,r.x,r.y,r.w,r.h,o.x+mid-blend,o.y+o.h-thick,span+blend*2,thick);
  }
  g.restore();
  return true;
 }

}

function frameOf(t,seed,hz,count) {
 const k=Math.floor(t*hz+seed);return ((k%count)+count)%count+1;
}
const fireArt={
 scorch(g,o){
  const id='snake.env.scorch.0'+(Math.abs(Math.floor(o.x+o.y))%2+1);
  // Roof mask prevents visual heat spilling into movement lanes.
  g.save();g.beginPath();g.rect(o.x+3,o.y+2,o.w-6,o.h-8);g.clip();
  decal(g,id,o.x+3,o.y+Math.min(o.h*.24,37),o.w-6,Math.min(34,o.h*.21),.48);
  g.restore();return true;
 },
 flame(g,x,y,s,seed,t){
  const type=Math.abs(Math.floor(seed*3))%2+1;
  const id='snake.env.flame.0'+type+'.0'+frameOf(t,seed,9,8),w=s*1.15,h=s*.96;
  decal(g,id,x-w/2,y-h*.92,w,h,.96);return true;
 },
 spark(g,x,y,i,u){
  const k=i%4+1,s=5-u*2.3;
  decal(g,'snake.env.spark.0'+k,x-s/2,y-s/2,s,s,.73-u*.38);return true;
 },
 smoke(g,x,y,u,j,seed,t){
  const id='snake.env.smoke.0'+(j%2+1)+'.0'+frameOf(t,seed+j*2,5,6),w=26+22*u,h=16+10*u;
  decal(g,id,x-w/2,y-h/2,w,h,.33*(1-u*.72));return true;
 }
};
const fire=()=>ready(firePage)?fireArt:null;

let cityIsReady=false,schoolIsReady=false;
const city=()=> (cityIsReady||(cityIsReady=cityPages.map(ready).every(Boolean)))?hooks:null;
const school=()=> (schoolIsReady||(schoolIsReady=ready(schoolPage)))?schoolHooks:null;

const townBakes=new WeakMap(),bankBakes=new WeakMap(),stripCrops=new Map();
function stripCrop(id,horiz){
 if(stripCrops.has(id))return stripCrops.get(id);
 const r=atlasById[id].rect,c=makeTile(id),p=c.getContext('2d').getImageData(0,0,r.w,r.h).data;
 const W=horiz?r.w:r.h,H=horiz?r.h:r.w;
 let l=W,R=0;
 for(let i=0;i<W;i++){
  let count=0;
  for(let j=0;j<H;j++){const x=horiz?i:j,y=horiz?j:i;if(p[(y*r.w+x)*4+3]>136)count++;}
  if(count>=Math.max(2,H*.16)){l=Math.min(l,i);R=Math.max(R,i+1);}
 }
 // Preserve minor-axis transparency and normalize only the straight run joins.
 if(R-l<=W*.40){l=0;R=W;}
 const cropped=horiz?{x:r.x+l,y:r.y,w:R-l,h:r.h}:{x:r.x,y:r.y+l,w:r.w,h:R-l};
 stripCrops.set(id,cropped);return cropped;
}
function staticStrip(g,b,id,horiz,opacity,length,cache){
  let part=cache.get(b);const {x,y,w,h}=b;
  if(!part){
   const c=document.createElement('canvas');c.width=Math.ceil(w*2);c.height=Math.ceil(h*2);
   const cx=c.getContext('2d');cx.scale(c.width/w,c.height/h);
   const crop=stripCrop(id,horiz),L=horiz?w:h,n=Math.max(1,Math.ceil(L/length)),stride=L/n;
   cx.globalAlpha=opacity;
   for(let i=0;i<n;i++){
    const at=i*stride,pad=n>1?1.2:0;
    cx.drawImage(atlasImage(id),crop.x,crop.y,crop.w,crop.h,horiz?at-pad:0,horiz?0:at-pad,horiz?stride+2*pad:w,horiz?h:stride+2*pad);
   }
   cache.set(b,part=c);
  }
  g.drawImage(part,x,y,w,h);return true;
}
function townTile(g,family,x,y,w,h,alpha){
  return woodRoom(g,'town.'+family,x,y,w,h,alpha);
}
const townStyles={
 snow(g,c){return townTile(g,'snow.tile.01',c.x-2,c.y-2,c.span+4,c.high+4,.92);},
 plaza(g,p){return townTile(g,'plaza.tile',p.x,p.y,p.w,p.h,.93);},
 road(g,o){
  const k=((Math.round(o.a/(Math.PI/4))%4)+4)%4;
  const dir=['h','se','v','ne'][k],id='town.road.'+o.art+'.'+dir;
  if(!atlasById[id])return false;
  const a=atlasById[id];
  decal(g,id,o.x-a.worldW*.5,o.y-a.worldH*.5,a.worldW,a.worldH,o.art===4?.69:.74);return true;
 },
 play(g,a){
  for(let i=0;i<4;i++){
   const x=a.x+a.w*(.18+(i%2)*.52),y=a.y+a.h*(.23+Math.floor(i/2)*.47);
   decal(g,'town.snow.scuff',x-25,y-11,50,22,.44);
  }
  return true;
 },
 water(g,x,y,w,h){return townTile(g,'river.tile',x,y,w,h,1);},
 bank(g,b){
  const horizontal=b.w>b.h;return staticStrip(g,b,'town.bank.'+(horizontal?'h':'v'),horizontal,.96,72,bankBakes);
 },
 bridge(g,b){
  decal(g,'town.bridge.'+(b.axis==='ns'?'v':'h'),b.x-1,b.y-1,b.w+2,b.h+2,1);return true;
 },
 rink(g,r){
  const w=r.w/2,h=r.h/2,x=r.x+w,y=r.y+h;
  g.save();g.beginPath();g.ellipse(x,y,w+4,h+4,0,0,Math.PI*2);g.clip();
  townTile(g,'snow.tile.02',r.x-5,r.y-5,r.w+10,r.h+10,1);
  g.restore();g.save();g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.clip();
  townTile(g,'rink.tile',r.x,r.y,r.w,r.h,1);g.restore();return true;
 },
 yard(g,a){return townTile(g,'snow.tile.02',a.x+1,a.y+1,a.w-2,a.h-2,.33);},
 gate(g,d){
  const v=d.h>d.w,axis=v?'v':'h';decal(g,'town.snow.track.'+axis,d.x,d.y,d.w,d.h,.59);return true;
 },
 barrier(g,b){
  if(b.kind!=='wall'&&b.kind!=='hedge')return false;
  const horiz=b.w>b.h,k=Math.abs(Math.trunc(b.x+b.y))%2+1;
  return staticStrip(g,b,'town.barrier.'+b.kind+'.'+(horiz?'h':'v')+'.0'+k,horiz,.99,76,townBakes);
 }
};
let townIsReady=false;
const town=()=>townIsReady||(townIsReady=ready(townPage))?townStyles:null;
const townEntryStyle={
 shadow(g,slot,x,y,w,h,alpha){
  g.save();g.globalCompositeOperation='multiply';decal(g,'town.shadow.'+slot,x,y,w,h,alpha);g.restore();return true;
 },
 threshold(g,x,y,span,vertical){
  const w=vertical?12:span,h=vertical?span:12;
  decal(g,'town.entry.threshold.'+(vertical?'v':'h'),x-w*.5,y-h*.5,w,h,.9);return true;
 },
 front(g,x,y,w,h){
  const id='town.entry.front',a=atlasById[id],r=a.rect,im=atlasImage(id);
  const S=a.aperture,dx=Math.max(5,w*.18),L=Math.round(S.left*r.w),R=Math.round(S.right*r.w);
  if(!(L>0&&R>L&&R<r.w))return false;
  const tonal=g.createLinearGradient(0,y,0,y+h);
  tonal.addColorStop(0,'#25232c');tonal.addColorStop(.72,'#5d473b');tonal.addColorStop(1,'#d8a77b');
  g.save();g.fillStyle=tonal;g.fillRect(x,y+3,w,h-3);
  g.drawImage(im,r.x,r.y,L,r.h,x-dx,y,dx,h);
  g.drawImage(im,r.x+L,r.y,R-L,r.h,x,y,w,h);
  g.drawImage(im,r.x+R,r.y,r.w-R,r.h,x+w,y,dx,h);
  g.restore();return true;
 }
};
let townEntryReady=false;
const townEntry=()=>townEntryReady||(townEntryReady=ready(townEntryPage))?townEntryStyle:null;
function townInterior(g,o){
 if(!ready(cityPages.at(-1)))return false;
 return woodRoom(g,'shared.room.floor.'+(o.plan==='shop'||o.plan==='living'?'light':'dark'),o.x+4,o.y+6,o.w-8,o.h-11,.71);
}
function townWall(g,x,y,w,h){
 if(!ready(cityPages.at(-1)))return false;
 return hooks.roomWall(g,{x,y,w,h,kind:'town'});
}

const woodBakes=new WeakMap();
const wood=(g,o)=>{
 if(o.kind!=='fence'&&o.kind!=='yard-fence')return false;
 if(!ready(cityPages[0]))return false;
 let b=woodBakes.get(o);
 if(!b){
  if(!townRenderer)townRenderer=prepareTown(resources[cityPages[0]]);
  const v=o.h>o.w,thick=v?Math.max(11,o.w):Math.max(15,o.h+5);
  const x=v?o.x+o.w/2-thick/2:o.x,y=v?o.y:o.y+o.h-thick,w=v?thick:o.w,h=v?o.h:thick;
  const c=document.createElement('canvas');c.width=Math.ceil(w*2);c.height=Math.ceil(h*2);
  const cx=c.getContext('2d');cx.setTransform(c.width/w,0,0,c.height/h,-x*c.width/w,-y*c.height/h);
  if(!townRenderer(cx,o))return false;
  b={c,x,y,w,h};woodBakes.set(o,b);
 }
 g.drawImage(b.c,b.x,b.y,b.w,b.h);return true;
};
function warm(theme){
 if(theme==='town'){request(townPage);request(townEntryPage);return;}
 if(theme==='school'){request(schoolPage);return;}
 for(const p of cityPages)request(p);
 if(['spider','bat','bone','alien'].includes(theme))request(themePage);
 if(theme==='snake')request(firePage);
}
globalThis.NightmareEnvironment=Object.freeze({city,school,wood,warm,fire,town,townEntry,townInterior,townWall});
request(cityPages[0]);
})();
