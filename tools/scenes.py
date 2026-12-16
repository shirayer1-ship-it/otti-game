# Scene backgrounds and props manifest (python3 tools/scenes.py > tools/scenes.json)
import json
E=[]
def bg(i,p,ar="16:9"): E.append({"id":i,"dir":"bg","prompt":p,"ar":ar})
def prop(i,p,key="white",size=640,d="props"): E.append({"id":i,"dir":d,"prompt":p,"ar":"1:1","key":key,"size":size})
bg("map","wide panoramic landscape of a magical sunny meadow seen slightly from above, a very large open flat bright green lawn filling the whole middle and lower part of the image (empty, no paths, no objects in the middle), a huge leafy tree framing the left edge, a small sparkling waterfall with rocks and a stream at the right edge, rolling hills and round trees in the distance at the top, blue sky with fluffy clouds in the top strip, little flowers at the edges")
bg("intro","magical twilight forest clearing with glowing fireflies, giant soft mushrooms, sparkly purple and turquoise light, cozy and wondrous, empty center stage on grass")
bg("s1","cozy magical cottage interior for a children's game, wooden floor, warm lamps, shelves with toys, round window, colorful rug, drawers, plants, wide empty floor in the center, warm golden light")
bg("s2","cheerful toy hospital clinic room for little creatures, pastel turquoise walls, small beds with patterned blankets, medicine cabinet with colorful bottles, a doctor's desk, big window with sun, empty floor in the center")
bg("s3","magical park with a little toy train track looping around, wooden benches, round trees, lamp posts, a gazebo, gentle hills, flowers, late afternoon sun, empty grass area in the center")
bg("s4","whimsical funhouse hall of magic mirrors with curvy ornate mirror frames on purple and pink walls, floating soap bubbles, sparkly lights, checkered floor, empty center")
bg("s5","magical space observatory at night: a dome with a big brass telescope at the side, deep purple starry sky with colorful planets, nebula and moons, glowing stars, empty sky in the center")
bg("s6","bright tropical beach kingdom with sandcastles, turquoise sea waves on the right, seashells, starfish, palm trees, buckets and spades, sunny sky, wide empty sand in the center")
bg("s7","cute pastel ice cream shop street with a striped purple awning stall on the left, ice cream signs without text, candy colored houses, sunny day, empty cobblestone plaza in the center")
bg("s8","magical library with tall wooden bookshelves, floating glowing books, spiral staircase, warm candlelight, sparkles in the air, a reading nook, empty center floor")
bg("s9","whimsical village square of round colorful mushroom shaped houses with round doors, bunting flags, a fountain, cobblestones, rolling hills behind, sunny, empty plaza in the center")
bg("s10","fairy tale story kingdom: a castle on a hill made of giant stacked books, winding road, rainbow, floating islands, golden light, wide empty meadow in the foreground")
bg("house","cozy round bedroom interior of a cute little monster: curved pastel turquoise walls, big round window with sky view, wooden floor, completely empty room with no furniture, soft daylight")
bg("race","cartoon racing road winding through green hills seen from the side, flat road along the bottom, blue sky, trees and flowers, side scroller game background")
bg("sea","underwater ocean scene, turquoise water, colorful coral reef at the bottom, light rays from the surface, bubbles, empty open water in the middle")
bg("sky","cheerful sky with fluffy clouds and floating little grassy islands, sunny, side scroller game background")
bg("night","starry night sky over a calm meadow, purple and blue, crescent moon, fireflies, peaceful")
# map landmarks
for i,p in [("m1","cute small cottage with a red tiled roof, a round window and a wooden door, small bushes"),
 ("m2","cute small white clinic building with a big red cross on the roof and a stethoscope sign, rounded"),
 ("m3","park corner with a wooden bench, a round green tree and a lamp post on a little patch of grass"),
 ("m4","pink vanity mirror with glowing light bulbs around the frame on a little purple dresser"),
 ("m5","golden brass telescope on a tripod with a small starry night cloud behind it"),
 ("m6","sandcastle with towers and a pink flag, a blue bucket and spade"),
 ("m7","ice cream stand cart with a purple striped awning and big ice cream cones"),
 ("m8","big open magic storybook with glowing pages and sparkles"),
 ("m9","two big glossy speech bubbles, one purple and one turquoise, with three dots"),
 ("m10","open fairy tale picture book with a castle popping up and a golden trophy beside it")]:
  prop(i,p,"green" if i in("m2","m9") else "white",560,"map")
for i,p,k in [("chest","closed wooden treasure chest with gold trim","white"),
 ("chest_open","open treasure chest overflowing with glowing gold coins and gems","white"),
 ("medal","shiny gold medal with a purple ribbon and a star","white"),
 ("trophy","shiny golden trophy cup with a star","white"),
 ("rocket","cute cartoon rocket ship with round windows, purple and turquoise, side view pointing up","white"),
 ("ship","cute small cartoon spaceship, round, turquoise and purple, side view","white"),
 ("car","cute cartoon race car side view facing left, purple with turquoise stripes","white"),
 ("train","cute cartoon steam locomotive side view facing left, purple and turquoise","white"),
 ("wagon","cute cartoon open train wagon side view, yellow, empty","white"),
 ("monster1","cute small fluffy round orange monster with a big open hungry mouth","white"),
 ("monster2","cute small round blue monster with horns and a big open hungry mouth","white"),
 ("monster3","cute small round pink monster with three eyes and a big open hungry mouth","white"),
 ("cust1","cute cartoon bear cub standing, waving, front view","white"),
 ("cust2","cute cartoon penguin standing, happy, front view","white"),
 ("cust3","cute cartoon cat standing, happy, front view","white"),
 ("cust4","cute cartoon bunny rabbit standing, happy, front view","white"),
 ("villager1","cute round yellow blob creature villager with a tiny hat, front view","white"),
 ("villager2","cute round pink blob creature villager with a flower on its head, front view","white"),
 ("villager3","cute round green blob creature villager with big glasses, front view","white"),
 ("villager4","cute round blue blob creature villager with a bow tie, front view","white"),
 ("mirror","ornate magic oval mirror with golden swirly frame, glowing purple glass","white"),
 ("castle","big finished sandcastle with four towers, flags, wall and a drawbridge","white"),
 ("bigcone","giant ice cream cone with five colorful scoops stacked and a cherry on top","white"),
 ("bigbook","giant closed magic book with a purple leather cover, gold corners and a glowing star","white"),
 ("bigbook_open","giant open magic book with glowing light bursting from the pages","white"),
 ("crab","cute cartoon red crab","white"),
 ("shell","cute pink seashell","white"),
 ("bucket","blue sand bucket filled with sand","white"),
 ("fishrod","cartoon fishing rod","white"),
 ("bench","wooden park bench","white"),
 ("planet1","cartoon planet with rings, purple","white"),("planet2","cartoon planet, turquoise with craters","white"),("planet3","cartoon planet, orange with stripes","white"),
 ("stand","ice cream stall counter with a purple and white striped awning, front view","white"),
 ("gate","magic stone garden gate with a wooden door closed","white"),
 ("stone","flat round mossy stepping stone seen from the side","white"),
 ("bubblehouse","round mushroom shaped village house with a round door","white"),
 ]:
  prop(i,p,k,640)
# Otti house decor
for i,p in [("d_bed","cute small kids bed with a purple blanket and star pillow"),("d_rug","round fluffy rug with turquoise and purple rings, seen from above at an angle"),
 ("d_aquarium","round fish bowl aquarium with two orange fish and plants"),("d_plant","potted plant with big round leaves in a yellow pot"),
 ("d_lamp","cute floor lamp with a mushroom shaped lampshade glowing"),("d_table","small round wooden table"),("d_shelf","small bookshelf with colorful books"),
 ("d_toybox","open toy box with toys"),("d_picture","framed painting of a rainbow and hills"),("d_beanbag","purple bean bag chair"),
 ("d_ball","colorful beach ball"),("d_teddy","teddy bear sitting"),("d_rocket","toy rocket"),("d_guitar","small toy guitar"),
 ("d_clock","cute round wall clock"),("d_star","glowing star shaped night light"),("d_cactus","cute cactus in a pot"),("d_globe","desk globe"),
 ("d_drum","toy drum"),("d_cake","birthday cake with candles"),("d_balloons","bunch of colorful balloons"),("d_castle","toy castle"),
 ("h_crown","golden crown with gems"),("h_party","party hat with stripes and a pompom"),("h_pirate","pirate hat"),("h_wizard","purple wizard hat with stars"),
 ("h_chef","white chef hat"),("h_cap","red baseball cap"),("h_flower","flower crown"),("h_astro","astronaut helmet"),("h_bow","big pink bow")]:
  prop(i,p,"green" if i in ("h_chef","h_astro") else "white",480,"decor")
print(json.dumps(E,ensure_ascii=False,indent=0))
