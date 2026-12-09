export type UserRole = 'student' | 'driver' | 'admin'

export type LandmarkCategory = 'campus' | 'gate' | 'academic' | 'hostel'

export type VehicleType = 'keke' | 'shuttle' | 'bike' | 'taxi'

export type DriverStatus = 'pending' | 'approved' | 'suspended'

export type PassType = 'daily' | 'weekly'

export interface Profile {
  id: string
  full_name: string
  phone: string | null
  role: UserRole
  student_id: string | null
  created_at: string
}

export interface Landmark {
  id: string
  name: string
  category: LandmarkCategory
  is_active: boolean
  sort_order: number
}

export interface Fare {
  id: string
  from_landmark_id: string
  to_landmark_id: string
  min_fare: number
  max_fare: number
}

export interface Driver {
  profile_id: string
  vehicle_type: VehicleType
  plate_number: string
  photo_url: string | null
  status: DriverStatus
  is_online: boolean
}

export interface DriverPass {
  id: string
  driver_id: string
  pass_type: PassType
  starts_at: string
  expires_at: string
  activated_by: string
}

export const ROLE_HOME_PATH: Record<UserRole, string> = {
  student: '/student',
  driver: '/driver',
  admin: '/admin',
}
