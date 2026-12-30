import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { centre, facing, gridFacing, lengthProfile, shapeGrid } from '../src/lib/ships/hull'

// a hull with a long body and a tall fin at its tail: what tells its nose from its tail
const ship = () => {
  const g = new THREE.Group()
  const body = new THREE.Mesh(new THREE.BoxGeometry(10, 1, 2, 10, 2, 2))
  const fin = new THREE.Mesh(new THREE.BoxGeometry(1, 3, 0.2, 2, 4, 1))
  fin.position.set(4.5, 2, 0)
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2, 0.2, 8, 2, 1, 6))
  wing.position.set(-2, 0, 1)
  g.add(body, fin, wing)
  centre(THREE, g)
  return g
}

test('two models of a hull facing the same way read alike, half a turn apart they do not', () => {
  const a = ship()
  const same = ship()
  const turned = ship()
  turned.rotation.y = Math.PI
  centre(THREE, turned)
  assert.ok(gridFacing(shapeGrid(THREE, a), shapeGrid(THREE, same)) > 0.15)
  assert.ok(gridFacing(shapeGrid(THREE, a), shapeGrid(THREE, turned)) < -0.15)
  assert.ok(facing(lengthProfile(THREE, a), lengthProfile(THREE, same)) > 0.5)
  assert.ok(facing(lengthProfile(THREE, a), lengthProfile(THREE, turned)) < -0.5)
})
