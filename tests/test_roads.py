"""GPS directions on the street graph, including partial one-way blocks."""

from browser import BrowserCase


class RoadTests(BrowserCase):
    def test_all_intersections_choose_shortest_legal_driving_routes(self):
        page = self.open_game()
        result = page.evaluate("""() => {
            startGame(true);
            player.inCar=makeCar('sedan',100,100,0);
            const intersections=new Map(NODES.map(n=>[n.cx+','+n.cy,n]));
            const lookup=p=>intersections.get(p.x+','+p.y);
            let pairs=0,steps=0;
            for(const end of NODES){
                const distances=alDist(end.id);
                for(const start of NODES){
                    if(start===end)continue;
                    pairs++;
                    focus.x=start.cx;focus.y=start.cy;
                    const path=routePts({x:end.cx,y:end.cy}).slice(1,-1);
                    if(path.length!==distances[start.id]+1 || lookup(path[0])!==start ||
                       lookup(path.at(-1))!==end) return ['wrong path',start.id,end.id];
                    for(let i=1;i<path.length;i++){
                        const a=lookup(path[i-1]),b=lookup(path[i]);
                        const d=a.cx===b.cx?(b.cy>a.cy?1:3):(b.cx>a.cx?0:2);
                        if(!canGo(a,d)||alNb(a,d)!==b)return ['illegal turn',a.id,b.id];
                        steps++;
                    }
                }
            }
            return ['ok',pairs,steps,NODES.length];
        }""")
        self.assertEqual(result[0], "ok", result)
        _, pairs, steps, size = result
        self.assertEqual(pairs, size * (size - 1))
        self.assertGreater(steps, pairs)

    def test_partial_one_way_blocks_use_the_correct_endpoints(self):
        page = self.open_game()
        result = page.evaluate("""() => {
            startGame(true);
            player.inCar=makeCar('sport',100,100,0);
            let checked=0;
            for(const a of NODES)for(const id of NADJ[a.id]){
                const b=NODES[id],d=a.cx===b.cx?(b.cy>a.cy?1:3):(b.cx>a.cx?0:2);
                if(canGo(a,d))continue;
                // Include trips with both ends in the same half of the block.
                // Using only nearest intersections would shortcut the loop.
                const at=u=>({x:a.cx+(b.cx-a.cx)*u,y:a.cy+(b.cy-a.cy)*u});
                for(const [start,end] of [[.25,.75],[.55,.85],[.15,.45]]){
                    const p=at(end),q=at(start);
                    Object.assign(focus,q);
                    const detour=routePts(p);
                    const nodes=detour.filter(s=>NODES.some(n=>n.cx===s.x&&n.cy===s.y));
                    if(!nodes.length||nodes[0].x!==a.cx||nodes[0].y!==a.cy||
                       nodes.at(-1).x!==b.cx||nodes.at(-1).y!==b.cy)return ['wrong endpoint',a.id,b.id];
                    Object.assign(focus,p);
                    const direct=routePts(q);
                    if(direct.length<2||direct.some(s=>(s.x-p.x)*(s.x-q.x)>0||
                       (s.y-p.y)*(s.y-q.y)>0))return ['unnecessary detour',a.id,b.id];
                    checked++;
                }
            }
            return ['ok',checked];
        }""")
        self.assertEqual(result[0], "ok", result)
        self.assertGreater(result[1], 0)

    def test_mode_switch_uses_the_same_destination_without_reusing_wrong_directions(self):
        page = self.open_game()
        result = page.evaluate("""() => {
            startGame(true);
            const a=NODES.find(n=>n.V.ow>0&&alNb(n,3)),b=alNb(a,3);
            focus.x=a.cx;focus.y=a.cy;
            const target={x:b.cx,y:b.cy}, car=makeCar('sedan',a.cx,a.cy,0);
            const path=c=>{player.inCar=c;return routePts(target);};
            return [path(null),path(car),path({boat:true}),path(car),path(null)];
        }""")
        walk, drive, boat, drive_again, walk_again = result
        self.assertEqual(walk, boat)
        self.assertEqual(walk, walk_again)
        self.assertEqual(drive, drive_again)
        self.assertGreater(len(drive), len(walk))

    def test_unreachable_route_does_not_draw_a_straight_line(self):
        page = self.open_game()
        result = page.evaluate("""() => {
            startGame(true);
            const start=NODES[0],end=NODES.at(-1),original=alDist;
            player.inCar=makeCar('sedan',start.cx,start.cy,0);
            focus.x=start.cx;focus.y=start.cy;
            alDist=()=>new Int16Array(NODES.length).fill(999);
            try {return routePts({x:end.cx,y:end.cy});}
            finally {alDist=original;}
        }""")
        self.assertEqual(result, [])
