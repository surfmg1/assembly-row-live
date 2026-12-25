import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenery_lib import *
if __name__ == '__main__':
    g = Glb2(); m = Model('stub_actors'); m.add(box(1, 1, 1, '#888888')); g.model(m, rays=8); g.save(os.path.join(ASSETS, 'scenery_actors.glb'))
