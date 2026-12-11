import { InstancedMesh, Mesh, Texture, type Material, type Scene } from 'three';

/** Frees the GPU memory of every mesh in `scene` (geometry, materials and their textures). */
export function disposeScene(scene: Scene): void {
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    object.geometry.dispose();
    const materials: Material[] = Array.isArray(object.material)
      ? object.material
      : [object.material];
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value instanceof Texture) value.dispose();
      }
      material.dispose();
    }
    if (object instanceof InstancedMesh) object.dispose();
  });
}
