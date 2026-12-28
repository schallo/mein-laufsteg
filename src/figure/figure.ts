import { type AnimationAction, AnimationMixer, type Bone, type BufferGeometry, Group, LoopOnce, type Material, MeshLambertMaterial, SkinnedMesh } from 'three';
import type { Hex, MoveId } from '../data/types';
import { paper } from '../world/lights';
import { type BoneName, buildBody, buildSkeleton, facePatch, type Region } from './body';
import { Face } from './face';
import { clipFrom, MOVES } from './moves';

const SKIN = '#fbc7a4';
const PLAIN = '#f2ece4';

export class Figure {
  readonly group = new Group();
  readonly bone: Record<BoneName, Bone>;
  private skeleton;
  private skin = paper(SKIN);
  private regions = new Map<Region, SkinnedMesh>();
  private face = new Face();
  private mixer = new AnimationMixer(this.group);
  private actions = new Map<string, AnimationAction>();
  private action?: AnimationAction;
  /** the move she is making right now */
  current: MoveId = 'stehen';
  private wide = false;

  constructor() {
    const { root, skeleton, bone } = buildSkeleton();
    this.bone = bone;
    this.skeleton = skeleton;
    this.group.add(root);
    const plain = paper(PLAIN);
    for (const { region, geometry } of buildBody())
      this.regions.set(region, this.bind(geometry, region === 'top' || region === 'shorts' ? plain : this.skin));
    this.face.paint('#8c3b2a');
    const face = this.bind(facePatch(), new MeshLambertMaterial({ map: this.face.texture, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
    face.castShadow = false;
    face.renderOrder = 2;
    this.play('stehen');
  }

  private bind(geometry: BufferGeometry, material: Material): SkinnedMesh {
    const mesh = new SkinnedMesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false; // she is always in view, and the bounds of a moving skin are costly
    this.group.add(mesh);
    this.group.updateMatrixWorld(true);
    mesh.bind(this.skeleton, mesh.matrixWorld);
    return mesh;
  }

  setSkin(hex: Hex) {
    this.skin.color.set(hex);
  }

  /** Blends into a move. `restart` starts it again if it is already running. */
  play(id: MoveId, restart = false) {
    const key = `${id}${this.wide}`;
    let next = this.actions.get(key);
    if (!next) {
      next = this.mixer.clipAction(clipFrom(MOVES[id], this.wide));
      if (!MOVES[id].loop) {
        next.setLoop(LoopOnce, 1);
        next.clampWhenFinished = true;
      }
      this.actions.set(key, next);
    }
    this.current = id;
    if (next === this.action && !restart) return;
    const before = this.action;
    this.action = next;
    next.reset().play();
    if (before && before !== next) next.crossFadeFrom(before, 0.2, false);
  }

  /** Holds one moment of a move, for the test page. */
  freeze(id: MoveId, t: number) {
    this.mixer.stopAllAction();
    this.action = undefined;
    this.play(id);
    this.action!.time = t;
    this.mixer.update(0);
    this.group.updateMatrixWorld(true);
  }

  update(dt: number) {
    this.mixer.update(dt);
  }
}
