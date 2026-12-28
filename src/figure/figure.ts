import { type AnimationAction, AnimationMixer, type Bone, type BufferGeometry, Group, LoopOnce, type Material, Matrix4, MeshLambertMaterial, Quaternion, SkinnedMesh, Vector3 } from 'three';
import { FEATURES, type Features } from '../data/face';
import type { Hex, MoveId, Piece, PieceId } from '../data/types';
import { colorsOf, type Outfit, wornPieces } from '../logic/outfit';
import { paper } from '../world/lights';
import { type BoneName, buildBody, buildSkeleton, facePatch, peaceHands, type Region } from './body';
import { Face } from './face';
import { buildGarment, FIXED, heart, type Garment } from './garments';
import { buildHair, type HairId } from './hair';
import { clipFrom, MOVES } from './moves';
import { legPoints, type Skirt, SkirtSolver } from './skirt';

export interface Look extends Features { hair: HairId; hairColor: Hex; skin: Hex }
export const FIRST_LOOK: Look = { ...FEATURES, hair: 'lange-wellen', hairColor: '#8c3b2a', skin: '#fbc7a4' };

interface Sewn { piece: Piece; garment: Garment; meshes: { part: string; mesh: SkinnedMesh; material: MeshLambertMaterial }[] }

/** plain top and shorts: clearly not skin, in any skin colour */
const PLAIN = '#8fa6bd';

const TURN = new Quaternion();
const HAND = new Quaternion();
const AXIS = new Vector3();
/** hand items lean a little forward and away from her */
const TILT = new Quaternion().setFromAxisAngle(new Vector3(0.85, 0, -0.5).normalize(), 0.26);

export class Figure {
  readonly group = new Group();
  readonly bone: Record<BoneName, Bone>;
  private skeleton;
  private skin = paper(FIRST_LOOK.skin);
  private regions = new Map<Region, SkinnedMesh>();
  /** things that belong to one pose, by its id */
  private props: SkinnedMesh[];
  private face = new Face();
  private mixer = new AnimationMixer(this.group);
  private actions = new Map<string, AnimationAction>();
  private action?: AnimationAction;
  /** the move she is making right now */
  current: MoveId = 'stehen';
  private wide = false;
  private sewn = new Map<PieceId, Sewn>();
  private worn: Sewn[] = [];
  private hair = new Map<string, SkinnedMesh>();
  private hairPaper = paper(FIRST_LOOK.hairColor);
  private look = FIRST_LOOK;
  private skirt?: { shape: Skirt; solver: SkirtSolver };
  /** how fast she moves through the world, metres per second; swings the skirt */
  readonly velocity = new Vector3();
  /** walking speed in this place, metres per second */
  pace = 1.4;

  constructor() {
    const { root, skeleton, bone } = buildSkeleton();
    this.bone = bone;
    this.skeleton = skeleton;
    this.group.add(root);
    const plain = paper(PLAIN);
    for (const { region, geometry } of buildBody())
      this.regions.set(region, this.bind(geometry, region === 'top' || region === 'shorts' ? plain : this.skin));
    this.props = Object.entries({ peace: this.bind(peaceHands(), this.skin), herz: this.bind(heart(), paper('#ff5fa8')) })
      .map(([id, mesh]) => Object.assign(mesh, { name: id }));
    const face = this.bind(facePatch(), new MeshLambertMaterial({ map: this.face.texture, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
    face.castShadow = false;
    face.renderOrder = 2;
    this.setLook(FIRST_LOOK);
    this.play('stehen');
  }

  private bind(geometry: BufferGeometry, material: Material): SkinnedMesh {
    const mesh = new SkinnedMesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false; // she is always in view, and the bounds of a moving skin are costly
    this.group.add(mesh);
    mesh.bind(this.skeleton, new Matrix4()); // sewn around the rest pose, wherever she stands right now
    return mesh;
  }

  /** Dresses her. Pieces are sewn once and kept, so a new colour or changing back is instant. */
  wear(outfit: Outfit) {
    this.worn = wornPieces(outfit).map(({ piece }) => this.sew(piece));
    for (const { piece, meshes, garment } of this.worn) {
      const colors = colorsOf(outfit, piece);
      for (const { part, material } of meshes)
        material.color.set(part === 'main' ? colors.main : part === 'trim' ? colors.trim! : garment.fixed ?? FIXED);
    }
    const shape = this.worn.find(w => w.garment.skirt)?.garment.skirt;
    if (shape !== this.skirt?.shape) this.skirt = shape && { shape, solver: new SkirtSolver(shape) };
    this.show();
    const wide = this.worn.some(w => w.garment.wide);
    if (wide !== this.wide) {
      this.wide = wide;
      this.play(this.current);
    }
  }

  setLook(look: Look) {
    this.look = look;
    this.skin.color.set(look.skin);
    this.hairPaper.color.set(look.hairColor);
    const { hair: _hair, hairColor, skin: _skin, ...features } = look;
    this.face.paint(features, hairColor);
    this.show();
  }

  private sew(piece: Piece): Sewn {
    let sewn = this.sewn.get(piece.id);
    if (!sewn) {
      const garment = buildGarment(piece.shape);
      const meshes = garment.meshes.map(({ part, geometry }) => {
        const material = paper(FIXED);
        const mesh = this.bind(geometry, material);
        mesh.name = `${piece.id}-${part}`;
        return { part, mesh, material };
      });
      sewn = { piece, garment, meshes };
      this.sewn.set(piece.id, sewn);
    }
    return sewn;
  }

  /** Decides which meshes are visible right now. */
  private show() {
    const handsFull = MOVES[this.current].bothHands;
    for (const s of this.sewn.values()) {
      const on = this.worn.includes(s) && !(handsFull && s.piece.kind === 'hand');
      for (const { mesh } of s.meshes) mesh.visible = on;
    }
    const covered = new Set(this.worn.flatMap(w => w.garment.covers));
    for (const [region, mesh] of this.regions) mesh.visible = !covered.has(region);

    for (const mesh of this.props) mesh.visible = mesh.name === this.current;
    if (this.current === 'peace') this.regions.get('haende')!.visible = false;

    const flat = this.worn.some(w => w.piece.flatHair);
    const crowned = !flat && this.worn.some(w => w.piece.place === 'kopf');
    const name = `haar-${this.look.hair}-${flat}${crowned ? '-krone' : ''}`;
    if (!this.hair.has(name)) {
      const mesh = this.bind(buildHair(this.look.hair, flat, crowned), this.hairPaper);
      mesh.name = name;
      this.hair.set(name, mesh);
    }
    for (const [key, mesh] of this.hair) mesh.visible = key === name;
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
    next.timeScale = id === 'gehen' ? this.pace / 1.4 : 1; // the move was made for 1.4 m/s
    this.current = id;
    this.show();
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
    this.velocity.set(0, 0, 0);
    this.settle(5);
  }

  update(dt: number) {
    this.mixer.update(dt);
    this.settle(dt);
  }

  /** What follows from the move: the skirt and the item in her hand. */
  private settle(dt: number) {
    const { huefte, griff, handL } = this.bone;
    this.group.updateMatrixWorld(true);
    // hand items stay upright, whatever the arm does
    this.group.getWorldQuaternion(TURN);
    griff.quaternion.copy(handL.getWorldQuaternion(HAND).invert().multiply(TURN).multiply(TILT));
    if (this.skirt) {
      const v = this.velocity.clone().applyQuaternion(huefte.getWorldQuaternion(HAND).invert());
      this.skirt.solver.solve(legPoints(this.bone), v, dt).forEach((angle, i) => {
        const a = (i / 8) * 2 * Math.PI;
        AXIS.set(-Math.cos(a), 0, Math.sin(a)); // turning around it lifts the cloth outwards
        this.bone[`rock${i}` as BoneName].quaternion.setFromAxisAngle(AXIS, angle - this.skirt!.shape.rest);
      });
    }
  }
}
