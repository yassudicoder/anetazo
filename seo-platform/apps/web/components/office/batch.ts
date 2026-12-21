import * as THREE from "three";

/*
 * Instanced drawing for the office. Every person, desk, chair and prop is made of
 * a handful of unit primitives. Each primitive is one InstancedMesh, so the whole
 * office draws in about a dozen calls. People are rigs of plain Object3D joints
 * (never added to the scene); each frame their part transforms are copied into
 * the instance matrices.
 *
 * The ink look: every solid part also draws an outline pass (the same instances,
 * pushed out along the surface by a fixed number of pixels and drawn back-face
 * only in ink), so the office reads like the site's hand-drawn illustrations.
 */

export type Prim =
  | "box"
  | "sphere"
  | "dome"
  | "cyl"
  | "taper"
  | "cone"
  | "torus"
  | "arc"
  | "capsule"
  | "glowBox"
  | "glowSphere"
  | "glowCyl";

function geometry(p: Prim): THREE.BufferGeometry {
  switch (p) {
    case "box":
    case "glowBox":
      return new THREE.BoxGeometry(1, 1, 1);
    case "sphere":
    case "glowSphere":
      return new THREE.SphereGeometry(0.5, 14, 10);
    case "dome":
      return new THREE.SphereGeometry(0.5, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2);
    case "cyl":
    case "glowCyl":
      return new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
    case "taper":
      return new THREE.CylinderGeometry(0.42, 0.5, 1, 14);
    case "cone":
      return new THREE.ConeGeometry(0.5, 1, 12);
    case "torus":
      return new THREE.TorusGeometry(0.5, 0.1, 6, 18);
    case "arc":
      return new THREE.TorusGeometry(0.5, 0.06, 6, 14, Math.PI);
    case "capsule":
      return new THREE.CapsuleGeometry(0.5, 1, 4, 10);
  }
}

const glow = (p: Prim) => p.startsWith("glow");

/** Outline copy of a primitive. Convex parts push out from their centre, so boxes and cylinders have no gaps at corners. */
function inkGeometry(p: Prim): THREE.BufferGeometry {
  const g = geometry(p);
  const pos = g.getAttribute("position");
  const nrm = g.getAttribute("normal");
  const out = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  const along = p === "torus" || p === "arc";
  for (let i = 0; i < pos.count; i += 1) {
    if (along) v.fromBufferAttribute(nrm, i);
    else v.fromBufferAttribute(pos, i);
    if (v.lengthSq() < 1e-8) v.set(0, 1, 0);
    v.normalize();
    out[i * 3] = v.x;
    out[i * 3 + 1] = v.y;
    out[i * 3 + 2] = v.z;
  }
  g.setAttribute("inkNormal", new THREE.BufferAttribute(out, 3));
  return g;
}

/** Ink outline pass. `uWidth` is in drawing-buffer pixels; parts already drawn in ink are skipped. */
export function inkMaterial(color = "#2b2b2e") {
  return new THREE.ShaderMaterial({
    uniforms: {
      uWidth: { value: 1.6 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uColor: { value: new THREE.Color(color) },
    },
    vertexShader: /* glsl */ `
      uniform float uWidth;
      uniform vec2 uRes;
      attribute vec3 inkNormal;
      void main() {
        mat4 mw = modelMatrix * instanceMatrix;
        vec3 n = mat3(mw) * inkNormal;
        float nl = length(n);
        bool skip = nl < 1e-6;
        #ifdef USE_INSTANCING_COLOR
          skip = skip || (instanceColor.r + instanceColor.g + instanceColor.b) < 0.12;
        #endif
        if (skip) {
          gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
          return;
        }
        vec4 clip = projectionMatrix * viewMatrix * mw * vec4(position, 1.0);
        vec2 dir = (projectionMatrix * viewMatrix * vec4(n / nl, 0.0)).xy;
        float dl = length(dir);
        if (dl > 1e-6) clip.xy += dir / dl * uWidth * 2.0 / uRes * clip.w;
        gl_Position = clip;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
    side: THREE.BackSide,
  });
}

export type V3 = [number, number, number];

export interface Slot {
  prim: Prim;
  obj: THREE.Object3D;
  color: THREE.Color;
  index: number;
  /** small details hidden when the camera is far away */
  fine?: boolean;
}

const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

export class Batch {
  slots: Slot[] = [];
  meshes = new Map<Prim, THREE.InstancedMesh>();
  outlines: THREE.InstancedMesh[] = [];
  private byPrim = new Map<Prim, Slot[]>();
  private byObj = new Map<THREE.Object3D, Slot>();
  private colorDirty = new Set<Prim>();
  hideFine = false;

  constructor(
    private readonly material: THREE.Material,
    private readonly glowMaterial: THREE.Material,
    private readonly ink?: THREE.Material,
  ) {}

  /** Adds a part under `parent`; returns its Object3D so callers can animate or hide it. */
  add(parent: THREE.Object3D, prim: Prim, color: string, pos: V3, scale: V3 | number, rot?: V3, fine?: boolean) {
    const obj = new THREE.Object3D();
    obj.position.set(pos[0], pos[1], pos[2]);
    if (typeof scale === "number") obj.scale.setScalar(scale);
    else obj.scale.set(scale[0], scale[1], scale[2]);
    if (rot) obj.rotation.set(rot[0], rot[1], rot[2]);
    parent.add(obj);
    const list = this.byPrim.get(prim) ?? [];
    const slot: Slot = { prim, obj, color: new THREE.Color(color), index: list.length, fine };
    list.push(slot);
    this.byPrim.set(prim, list);
    this.slots.push(slot);
    this.byObj.set(obj, slot);
    return obj;
  }

  setColor(obj: THREE.Object3D, color: string) {
    const slot = this.byObj.get(obj);
    if (!slot) return;
    const next = new THREE.Color(color);
    if (next.equals(slot.color)) return;
    slot.color.copy(next);
    const mesh = this.meshes.get(slot.prim);
    if (mesh) {
      mesh.setColorAt(slot.index, slot.color);
      this.colorDirty.add(slot.prim);
    }
  }

  build(): THREE.InstancedMesh[] {
    const outlines: THREE.InstancedMesh[] = [];
    for (const [prim, list] of this.byPrim) {
      const mesh = new THREE.InstancedMesh(geometry(prim), glow(prim) ? this.glowMaterial : this.material, list.length);
      mesh.frustumCulled = false;
      list.forEach((s) => mesh.setColorAt(s.index, s.color));
      this.meshes.set(prim, mesh);
      if (this.ink && !glow(prim)) {
        const line = new THREE.InstancedMesh(inkGeometry(prim), this.ink, list.length);
        // same instances: share the matrix and colour buffers, so sync() moves both
        line.instanceMatrix = mesh.instanceMatrix;
        line.instanceColor = mesh.instanceColor;
        line.frustumCulled = false;
        outlines.push(line);
      }
    }
    this.outlines = outlines;
    this.sync();
    return [...this.meshes.values(), ...outlines];
  }

  /** Copies world transforms of every part into the instance buffers. Call after updating the rigs. */
  sync() {
    for (const [prim, list] of this.byPrim) {
      const mesh = this.meshes.get(prim);
      if (!mesh) continue;
      for (const s of list) {
        if (this.hideFine && s.fine) mesh.setMatrixAt(s.index, ZERO);
        else mesh.setMatrixAt(s.index, s.obj.matrixWorld);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.boundingSphere = null;
      if (this.colorDirty.has(prim) && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    this.colorDirty.clear();
  }

  dispose() {
    for (const m of [...this.meshes.values(), ...this.outlines]) {
      m.geometry.dispose();
      m.dispose();
    }
  }
}

/** Hatched round shadow (like the shadows under the site's illustrations), used instead of shadow maps. */
let blob: THREE.Texture | null = null;
export function blobTexture() {
  if (blob) return blob;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  // a soft tone underneath so the shadow still reads when the hatching is too small to see
  const tone = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  tone.addColorStop(0, "rgba(30,32,40,0.16)");
  tone.addColorStop(0.7, "rgba(30,32,40,0.07)");
  tone.addColorStop(1, "rgba(30,32,40,0)");
  g.fillStyle = tone;
  g.fillRect(0, 0, 128, 128);
  // ink hatching, fading out towards the edge
  g.save();
  g.beginPath();
  g.arc(64, 64, 58, 0, Math.PI * 2);
  g.clip();
  g.strokeStyle = "rgba(43,43,46,0.55)";
  g.lineWidth = 2.2;
  g.lineCap = "round";
  for (let k = -140; k < 140; k += 9) {
    g.beginPath();
    g.moveTo(k, 128);
    g.lineTo(k + 128 * 0.84, 0);
    g.stroke();
  }
  g.restore();
  g.globalCompositeOperation = "destination-in";
  const fade = g.createRadialGradient(64, 64, 10, 64, 64, 62);
  fade.addColorStop(0, "rgba(0,0,0,1)");
  fade.addColorStop(0.62, "rgba(0,0,0,0.85)");
  fade.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = fade;
  g.fillRect(0, 0, 128, 128);
  g.globalCompositeOperation = "source-over";
  blob = new THREE.CanvasTexture(c);
  blob.anisotropy = 4;
  return blob;
}
