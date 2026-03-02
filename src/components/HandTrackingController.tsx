import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { toast } from 'sonner'

export interface HandTrackingState {
  leftHand: XRHand | null
  rightHand: XRHand | null
  leftHandVisible: boolean
  rightHandVisible: boolean
  leftPinchActive: boolean
  rightPinchActive: boolean
  leftPinchPosition: THREE.Vector3 | null
  rightPinchPosition: THREE.Vector3 | null
  gesture: GestureType
}

export type GestureType = 
  | 'none'
  | 'pinch-grab'
  | 'pinch-select'
  | 'two-hand-scale'
  | 'two-hand-rotate'
  | 'palm-push'
  | 'pointing'
  | 'thumbs-up'

interface HandJointData {
  position: THREE.Vector3
  rotation: THREE.Quaternion
}

export class HandTrackingController {
  private scene: THREE.Scene
  private renderer: THREE.WebGLRenderer
  private session: XRSession | null = null
  
  private leftHandModel: THREE.Group | null = null
  private rightHandModel: THREE.Group | null = null
  
  private leftHandJoints: Map<string, HandJointData> = new Map()
  private rightHandJoints: Map<string, HandJointData> = new Map()
  
  private state: HandTrackingState = {
    leftHand: null,
    rightHand: null,
    leftHandVisible: false,
    rightHandVisible: false,
    leftPinchActive: false,
    rightPinchActive: false,
    leftPinchPosition: null,
    rightPinchPosition: null,
    gesture: 'none'
  }
  
  private callbacks: {
    onGestureDetected?: (gesture: GestureType) => void
    onPinchStart?: (hand: 'left' | 'right', position: THREE.Vector3) => void
    onPinchMove?: (hand: 'left' | 'right', position: THREE.Vector3) => void
    onPinchEnd?: (hand: 'left' | 'right') => void
    onStateChange?: (state: HandTrackingState) => void
  } = {}

  private leftHandCursor: THREE.Mesh | null = null
  private rightHandCursor: THREE.Mesh | null = null
  private selectionRay: THREE.Line | null = null
  
  constructor(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.scene = scene
    this.renderer = renderer
    this.createHandVisuals()
  }

  private createHandVisuals() {
    const cursorGeometry = new THREE.SphereGeometry(0.02, 16, 16)
    const leftCursorMaterial = new THREE.MeshBasicMaterial({
      color: 0x00d4ff,
      transparent: true,
      opacity: 0.8
    })
    const rightCursorMaterial = new THREE.MeshBasicMaterial({
      color: 0x00ff88,
      transparent: true,
      opacity: 0.8
    })
    
    this.leftHandCursor = new THREE.Mesh(cursorGeometry, leftCursorMaterial)
    this.leftHandCursor.visible = false
    this.scene.add(this.leftHandCursor)
    
    this.rightHandCursor = new THREE.Mesh(cursorGeometry, rightCursorMaterial)
    this.rightHandCursor.visible = false
    this.scene.add(this.rightHandCursor)

    const rayGeometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -2)
    ])
    const rayMaterial = new THREE.LineBasicMaterial({
      color: 0x00d4ff,
      transparent: true,
      opacity: 0.5
    })
    this.selectionRay = new THREE.Line(rayGeometry, rayMaterial)
    this.selectionRay.visible = false
    this.scene.add(this.selectionRay)
  }

  public async initialize(session: XRSession): Promise<boolean> {
    this.session = session

    try {
      const referenceSpace = await session.requestReferenceSpace('local')
      
      session.addEventListener('inputsourceschange', (event: XRInputSourcesChangeEvent) => {
        this.handleInputSourcesChange(event)
      })

      return true
    } catch (error) {
      console.error('Failed to initialize hand tracking:', error)
      return false
    }
  }

  private handleInputSourcesChange(event: XRInputSourcesChangeEvent) {
    if (event.added) {
      event.added.forEach((source: XRInputSource) => {
        if (source.hand) {
          console.log(`Hand tracking detected: ${source.handedness}`)
          toast.success(`${source.handedness} hand tracking active!`)
        }
      })
    }
  }

  public update(frame: XRFrame, referenceSpace: XRReferenceSpace) {
    if (!this.session) return

    const inputSources = this.session.inputSources
    
    for (const source of inputSources) {
      if (source.hand) {
        this.updateHand(frame, source, referenceSpace)
      }
    }

    this.detectGestures()
    
    if (this.callbacks.onStateChange) {
      this.callbacks.onStateChange(this.state)
    }
  }

  private updateHand(frame: XRFrame, source: XRInputSource, referenceSpace: XRReferenceSpace) {
    const hand = source.hand
    if (!hand) return

    const handedness = source.handedness
    const joints = handedness === 'left' ? this.leftHandJoints : this.rightHandJoints
    const cursor = handedness === 'left' ? this.leftHandCursor : this.rightHandCursor

    const jointNames = [
      'wrist',
      'thumb-tip', 'index-finger-tip', 'middle-finger-tip', 'ring-finger-tip', 'pinky-finger-tip',
      'index-finger-phalanx-proximal', 'thumb-phalanx-proximal'
    ]

    let handVisible = false
    const indexTipPosition = new THREE.Vector3()
    const thumbTipPosition = new THREE.Vector3()

    for (const jointName of jointNames) {
      const joint = hand.get(jointName as XRHandJoint)
      if (joint && frame.getJointPose) {
        const pose = frame.getJointPose(joint, referenceSpace)
        if (pose) {
          handVisible = true
          const position = new THREE.Vector3(
            pose.transform.position.x,
            pose.transform.position.y,
            pose.transform.position.z
          )
          const rotation = new THREE.Quaternion(
            pose.transform.orientation.x,
            pose.transform.orientation.y,
            pose.transform.orientation.z,
            pose.transform.orientation.w
          )
          
          joints.set(jointName, { position, rotation })

          if (jointName === 'index-finger-tip') {
            indexTipPosition.copy(position)
          }
          if (jointName === 'thumb-tip') {
            thumbTipPosition.copy(position)
          }
        }
      }
    }

    if (handedness === 'left') {
      this.state.leftHandVisible = handVisible
      this.state.leftHand = hand
    } else {
      this.state.rightHandVisible = handVisible
      this.state.rightHand = hand
    }

    if (cursor && handVisible) {
      cursor.visible = true
      cursor.position.copy(indexTipPosition)
    } else if (cursor) {
      cursor.visible = false
    }

    const pinchDistance = indexTipPosition.distanceTo(thumbTipPosition)
    const isPinching = pinchDistance < 0.03

    if (handedness === 'left') {
      if (isPinching && !this.state.leftPinchActive) {
        this.state.leftPinchActive = true
        this.state.leftPinchPosition = indexTipPosition.clone()
        if (this.callbacks.onPinchStart) {
          this.callbacks.onPinchStart('left', indexTipPosition.clone())
        }
      } else if (!isPinching && this.state.leftPinchActive) {
        this.state.leftPinchActive = false
        this.state.leftPinchPosition = null
        if (this.callbacks.onPinchEnd) {
          this.callbacks.onPinchEnd('left')
        }
      } else if (isPinching && this.state.leftPinchActive) {
        this.state.leftPinchPosition = indexTipPosition.clone()
        if (this.callbacks.onPinchMove) {
          this.callbacks.onPinchMove('left', indexTipPosition.clone())
        }
      }
    } else {
      if (isPinching && !this.state.rightPinchActive) {
        this.state.rightPinchActive = true
        this.state.rightPinchPosition = indexTipPosition.clone()
        if (this.callbacks.onPinchStart) {
          this.callbacks.onPinchStart('right', indexTipPosition.clone())
        }
      } else if (!isPinching && this.state.rightPinchActive) {
        this.state.rightPinchActive = false
        this.state.rightPinchPosition = null
        if (this.callbacks.onPinchEnd) {
          this.callbacks.onPinchEnd('right')
        }
      } else if (isPinching && this.state.rightPinchActive) {
        this.state.rightPinchPosition = indexTipPosition.clone()
        if (this.callbacks.onPinchMove) {
          this.callbacks.onPinchMove('right', indexTipPosition.clone())
        }
      }
    }

    if (this.selectionRay && handedness === 'right' && handVisible) {
      const indexProximal = joints.get('index-finger-phalanx-proximal')
      if (indexProximal) {
        this.selectionRay.visible = true
        this.selectionRay.position.copy(indexProximal.position)
        
        const direction = new THREE.Vector3()
        direction.copy(indexTipPosition).sub(indexProximal.position).normalize()
        this.selectionRay.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 0, -1),
          direction
        )
      }
    }
  }

  private detectGestures() {
    let detectedGesture: GestureType = 'none'

    if (this.state.leftPinchActive && this.state.rightPinchActive) {
      if (this.state.leftPinchPosition && this.state.rightPinchPosition) {
        const distance = this.state.leftPinchPosition.distanceTo(this.state.rightPinchPosition)
        
        if (distance < 0.3) {
          detectedGesture = 'two-hand-rotate'
        } else {
          detectedGesture = 'two-hand-scale'
        }
      }
    } else if (this.state.leftPinchActive || this.state.rightPinchActive) {
      detectedGesture = 'pinch-grab'
    } else if (this.state.rightHandVisible && this.isPointingGesture(this.rightHandJoints)) {
      detectedGesture = 'pointing'
    } else if (this.state.leftHandVisible && this.isThumbsUpGesture(this.leftHandJoints)) {
      detectedGesture = 'thumbs-up'
    } else if (this.state.rightHandVisible && this.isPalmPushGesture(this.rightHandJoints)) {
      detectedGesture = 'palm-push'
    }

    if (detectedGesture !== this.state.gesture) {
      this.state.gesture = detectedGesture
      if (this.callbacks.onGestureDetected && detectedGesture !== 'none') {
        this.callbacks.onGestureDetected(detectedGesture)
      }
    }
  }

  private isPointingGesture(joints: Map<string, HandJointData>): boolean {
    const indexTip = joints.get('index-finger-tip')
    const middleTip = joints.get('middle-finger-tip')
    const ringTip = joints.get('ring-finger-tip')
    const pinkyTip = joints.get('pinky-finger-tip')
    const wrist = joints.get('wrist')

    if (!indexTip || !middleTip || !wrist) return false

    const indexToWrist = indexTip.position.distanceTo(wrist.position)
    const middleToWrist = middleTip.position.distanceTo(wrist.position)

    return indexToWrist > middleToWrist * 1.1
  }

  private isThumbsUpGesture(joints: Map<string, HandJointData>): boolean {
    const thumbTip = joints.get('thumb-tip')
    const indexTip = joints.get('index-finger-tip')
    const wrist = joints.get('wrist')

    if (!thumbTip || !indexTip || !wrist) return false

    const thumbHeight = thumbTip.position.y - wrist.position.y
    const indexHeight = indexTip.position.y - wrist.position.y

    return thumbHeight > indexHeight && thumbHeight > 0.05
  }

  private isPalmPushGesture(joints: Map<string, HandJointData>): boolean {
    const wrist = joints.get('wrist')
    const indexTip = joints.get('index-finger-tip')
    const middleTip = joints.get('middle-finger-tip')
    const ringTip = joints.get('ring-finger-tip')
    const pinkyTip = joints.get('pinky-finger-tip')

    if (!wrist || !indexTip || !middleTip || !ringTip || !pinkyTip) return false

    const avgFingerZ = (indexTip.position.z + middleTip.position.z + 
                        ringTip.position.z + pinkyTip.position.z) / 4

    return Math.abs(avgFingerZ - wrist.position.z) < 0.05
  }

  public onGestureDetected(callback: (gesture: GestureType) => void) {
    this.callbacks.onGestureDetected = callback
  }

  public onPinchStart(callback: (hand: 'left' | 'right', position: THREE.Vector3) => void) {
    this.callbacks.onPinchStart = callback
  }

  public onPinchMove(callback: (hand: 'left' | 'right', position: THREE.Vector3) => void) {
    this.callbacks.onPinchMove = callback
  }

  public onPinchEnd(callback: (hand: 'left' | 'right') => void) {
    this.callbacks.onPinchEnd = callback
  }

  public onStateChange(callback: (state: HandTrackingState) => void) {
    this.callbacks.onStateChange = callback
  }

  public getState(): HandTrackingState {
    return { ...this.state }
  }

  public dispose() {
    if (this.leftHandCursor) {
      this.scene.remove(this.leftHandCursor)
    }
    if (this.rightHandCursor) {
      this.scene.remove(this.rightHandCursor)
    }
    if (this.selectionRay) {
      this.scene.remove(this.selectionRay)
    }
    
    this.leftHandJoints.clear()
    this.rightHandJoints.clear()
  }
}
