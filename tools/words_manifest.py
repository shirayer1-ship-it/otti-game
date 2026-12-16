# builds tools/words.json (illustrations for words marked * in src/content/data/words.txt)
import json, re, hashlib
OVR={"dad":"friendly cartoon dad character smiling","grandpa":"friendly cartoon grandpa with glasses","mom":"friendly cartoon mom character smiling",
"grandma":"friendly cartoon grandma with glasses and a bun","girl":"cute cartoon little girl waving","boy":"cute cartoon little boy waving",
"queen":"cute cartoon queen with a crown","king":"cute cartoon king with a crown and red cape","princess":"cute cartoon princess",
"angel":"cute cartoon angel child with little wings and halo","hamsa":"hamsa hand amulet, turquoise","kippah":"colorful knitted jewish kippah skullcap",
"sukkah":"small sukkah hut decorated with hanging fruits","classroom":"cartoon school classroom with small desks and a green chalkboard",
"city":"cute cartoon small city with colorful buildings","hill":"single round green grassy hill with a little tree","night":"cozy night scene with moon and stars over a little hill",
"sky":"blue sky with fluffy clouds and a sun","water":"glass of clear water with a splash","sea":"sea waves with a little sailboat","garden":"small flower garden with a fence",
"roof":"red tiled roof of a small house","hand":"cartoon open hand waving","eye":"single big cartoon eye","teeth":"cartoon smile showing white teeth",
"tooth":"single cute cartoon tooth with a smile","ear":"cartoon ear","wave":"single big turquoise ocean wave","lightning":"yellow lightning bolt from a small cloud",
"rock hyrax":"cute rock hyrax animal","date fruit":"pile of brown date fruits","gift box":"wrapped gift box with a bow","garden gnome":"cute garden gnome with red hat",
"letter envelope":"envelope letter with a heart stamp","school bag":"colorful school bag","beach umbrella":"striped beach umbrella","police officer":"cute cartoon police officer",
"doctor":"cute cartoon doctor with a stethoscope","crescent moon":"smiling crescent moon","snow":"snowman in snow","rain":"cloud with rain drops","rainbow":"rainbow arch with clouds",
"fire":"campfire with flames","money":"stack of gold coins and a bill","fruits":"basket of mixed fruits","vegetables":"basket of vegetables","tea":"cup of tea with steam",
"light":"glowing light bulb","sand":"pile of sand with a spade","star":"shiny yellow star","lamp":"table lamp glowing","sailing boat":"small sailing boat on water",
"hanukkah menorah":"golden hanukkah menorah with candles","dreidel":"wooden dreidel spinning top","shofar":"ram's horn shofar","matzah":"matzah crackers","flag":"blue and white flag on a pole waving",
"bridge":"small wooden arch bridge","tent":"camping tent","cave":"rocky cave entrance","moon":"full moon smiling","island":"small tropical island with a palm tree",
"palace":"fairy tale palace","beach":"beach with sand and a palm tree","tower":"tall stone tower","gate":"wooden garden gate","bench":"wooden park bench","pit":"hole in the ground",
"wooden crate":"wooden crate box","drink":"glass of juice with a straw","dust":"cloud of dust","stone":"round grey stone","challah bread":"braided challah bread",
"carpet":"rolled colorful carpet","jam":"jar of strawberry jam","pita bread":"pita bread","corn":"corn cob","knife":"butter knife","pot":"cooking pot",
"slide":"playground slide","swing":"playground swing","seashell":"pink seashell","whale":"cute blue whale","kite":"colorful kite flying","bell":"golden bell",
"socks":"pair of striped socks","gloves":"pair of woolly gloves","boots":"pair of rain boots","trousers":"pair of blue jeans trousers","dress":"girl's pink dress",
"diamond":"sparkling diamond gem","wheel":"cartoon wheel tyre","costume":"party costume","scroll":"paper scroll","magnet":"red horseshoe magnet","harmonica":"harmonica",
"bubble":"big soap bubble","shirt":"t-shirt","box":"cardboard box","garlic":"garlic bulb","sugar":"bowl of white sugar cubes","milk":"glass bottle of milk","egg":"white egg",
"cheese":"wedge of yellow cheese with holes","hummus":"bowl of hummus with olive oil","toothbrush":"toothbrush","comb":"hair comb","nail":"metal nail","bathtub":"bathtub with bubbles",
"bowl":"empty soup bowl","cloud":"fluffy white cloud","dove":"white dove","computer":"laptop computer","doll":"cute rag doll","puppy":"cute puppy","teddy bear":"teddy bear",
"fish":"cute orange fish","dog":"cute dog","cat":"cute cat","horse":"cute horse","bird":"cute little blue bird","lion":"cute lion cub","tiger":"cute tiger cub",
"ring":"golden ring with a gem","notebook":"school notebook","glasses":"pair of round eyeglasses","scissors":"pair of scissors","hammer":"hammer","ticket":"ticket",
"backpack":"backpack","ice cream":"ice cream cone","chocolate":"bar of chocolate","pizza":"slice of pizza","feather":"single colorful feather","newspaper":"folded newspaper",
"hat":"brown hat","chair":"wooden chair","door":"wooden door","window":"house window with curtains","closet":"wooden wardrobe closet","clock":"alarm clock","towel":"folded towel",
"key":"golden key","crown":"golden crown","candle":"lit candle","bread":"loaf of bread","flower":"red flower","tree":"leafy tree","sun":"smiling sun","book":"closed book",
"carrot":"carrot","grapes":"bunch of purple grapes","telephone":"smartphone","bus":"yellow bus","truck":"truck","car":"small car","airplane":"airplane","ship":"cruise ship",
"helicopter":"helicopter","bicycle":"bicycle","train":"steam train","umbrella":"open umbrella","pencil":"pencil","rope":"coil of rope","needle":"sewing needle with thread",
"trash can":"green trash can","spoon":"spoon","plate":"empty dinner plate","jug":"clay water jug","tray":"serving tray","basket":"wicker basket","gold":"pile of gold nuggets",
"wing":"single bird wing","map":"treasure map","lantern":"old lantern","lettuce":"head of lettuce","pear":"pear","shoe":"sneaker shoe","camel":"cute camel","cow":"cute cow",
"snake":"cute snake","turtle":"cute turtle","pineapple":"pineapple","banana":"banana","mirror":"hand mirror","pumpkin":"pumpkin","ant":"cute ant","owl":"cute owl",
"hoopoe":"cute hoopoe bird","parrot":"cute parrot","fox":"cute fox","snail":"cute snail","monkey":"cute monkey","bee":"cute bee","hedgehog":"cute hedgehog","rooster":"cute rooster",
"bear":"cute brown bear","elephant":"cute elephant","rabbit":"cute bunny","mouse":"cute mouse","panda":"cute panda","butterfly":"butterfly","frog":"cute frog","zebra":"cute zebra",
"donkey":"cute donkey","sheep":"cute sheep","ox":"cute ox","crab":"cute crab","jellyfish":"cute jellyfish","octopus":"cute octopus","starfish":"cute starfish","spider":"cute spider",
"dolphin":"cute dolphin","crocodile":"cute crocodile","hippopotamus":"cute hippo","rhinoceros":"cute rhino","chick":"cute yellow chick","sandal":"sandal","bed":"kids bed","pocket":"pocket",
"kettle":"kettle","table":"wooden table","ladder":"wooden ladder","bottle":"plastic water bottle","apple":"red apple","orange":"orange fruit","strawberry":"strawberry","ball":"soccer ball",
"cake":"birthday cake","coat":"winter coat","guitar":"guitar","cabbage":"cabbage","lemon":"lemon","pomegranate":"pomegranate","olive":"green olives on a branch","watermelon":"slice of watermelon",
"cup":"cup","soap":"bar of soap with bubbles","drum":"toy drum","house":"cute house","honey":"honey pot","kiwi":"kiwi fruit cut in half","chalk":"colored chalk sticks","rake":"garden rake"}
E=[]
for l in open('src/content/data/words.txt',encoding='utf8'):
  if l.startswith('#') or '|' not in l: continue
  p=[s.strip() for s in l.split('|')]
  flags=p[3] if len(p)>3 else ''
  if '*' not in flags: continue
  en=p[1]
  wid='w_'+re.sub(r'[^a-z0-9]+','_',en.lower()).strip('_')
  E.append({"id":wid,"dir":"words","prompt":"cute 3D cartoon "+OVR.get(en,en)+", children's game picture card icon","ar":"1:1","style":"natural" if p[2] in ("food","animals","nature","body") else None,"key":"green" if 'g' in flags.split() else "white","size":384})
ids=[e['id'] for e in E]; assert len(ids)==len(set(ids)), [i for i in ids if ids.count(i)>1]
json.dump(E,open('tools/words.json','w'),ensure_ascii=False,indent=0); print(len(E))
