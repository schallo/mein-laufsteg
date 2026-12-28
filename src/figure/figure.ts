import { type Bone, type BufferGeometry, Group, type Material, MeshLambertMaterial, SkinnedMesh } from 'three';
import type { Hex } from '../data/types';
import { paper } from '../world/lights';
import { type BoneName, buildBody, buildSkeleton, facePatch, type Region } from './body';
import { Face } from './face';

const SKIN = '#fbc7a4';
const PLAIN = '#f2ece4';

export class Figure {
  readonly group = new Group();
  readonly bone: Record<BoneName, Bone>;
  private skeleton;
  private skin = paper(SKIN);
  private regions = new Map<Region, SkinnedMesh>();
  private face = new Face();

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

  update(_dt: number) {}
}
