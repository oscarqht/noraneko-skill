// The reference picture as a ruler. at(u, v) turns a place in the picture (0..1 from the left and from the top) into a place in the world,
// tall(p, share) turns a share of the picture height into metres at that place.
import * as T from 'three';
export function ruler(shot) {
  const cam = new T.PerspectiveCamera(shot.f, shot.a || 1.5, .1, 2000); cam.position.set(...shot.p); cam.rotation.order = 'YXZ'; const d0 = new T.Vector3(...shot.t).sub(cam.position).normalize(); cam.rotation.set(Math.asin(d0.y), Math.atan2(-d0.x, -d0.z), 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const o = cam.position, f = cam.getWorldDirection(new T.Vector3());
  const at = (u, v, floor) => { const d = new T.Vector3(u * 2 - 1, 1 - v * 2, .5).unproject(cam).sub(o).normalize(), g = typeof floor === 'number' ? () => floor : floor, P = t => [o.x + d.x * t, o.y + d.y * t, o.z + d.z * t]; let p = .2; for (let t = .3; t < 900; p = t, t += Math.max(.04, t * .008)) { const q = P(t); if (q[1] <= g(q[0], q[2])) { let a = p, b = t; for (let i = 0; i < 18; i++) { const m = (a + b) / 2, r = P(m); r[1] <= g(r[0], r[2]) ? b = m : a = m; } return P(b); } } return P(300); };
  return { at, tall: (p, share) => share * 2 * Math.tan(shot.f * Math.PI / 360) * new T.Vector3(...p).sub(o).dot(f) };
}
