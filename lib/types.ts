export interface Booking {
  _id: string
  parentId: {
    _id: string
    name: string
    username: string
    phone?: string
    email?: string
  }
  childId: {
    _id: string
    fullName: string
    schoolName: string
    dateOfBirth?: string
    emergencyContactName?: string
    emergencyContactNumber?: string[]
  }
  routeId?: {
    _id: string
    routeName: string
    routeType: string
    routeFare: number
    routeTime: string
    driverId?: string
    startLocation?: { name: string }
    endLocation?: { name: string }
    stops?: Stop[]
  }
  dateAndTime?: { date: string; time: string; type: "pickup" | "dropoff" | "both" }[]
  pickupLocation: string
  dropOffLocation: string
  dropOffTime: string
  totalPayment: number
  credit: number
  isApprove: boolean
  rideType?: "homeToSchool" | "schoolToHome"
  status: "inProgress" | "completed" | "cancelled"
  stopAges?: string[]
  newRoute?: boolean
  onTime?: boolean
  driverId?: string
  createdAt: string
  updatedAt: string
}

export interface Stop {
  _id?: string
  name: string
  arrivalTime?: string
  order: number
  location?: {
    type: string
    coordinates: number[]
  }
}

export interface Vehicle {
  _id: string
  regNum: string
  type: string
  capacity: number
  fitNessCertificate?: {
    public_id: string
    url: string
  }
  insurance?: {
    public_id: string
    url: string
  }
  motDate?: string
  insuranceExpire?: string
  driverId?: {
    _id: string
    name: string
    email: string
    phone?: string
  }
  createdAt: string
  updatedAt: string
}

export interface DriverDetails {
  _id: string
  userId: {
    _id: string
    name: string
    email: string
    phone?: string
    emergencyContact?: string
    location?: string
    role: string
    avatar?: { url: string; public_id: string }
  }
  assignedVehicle?: Vehicle
  AssignedRoute?: Route
  license?: {
    public_id: string
    url: string
  }
  certificate?: {
    public_id: string
    url: string
  }
  status: "active" | "deactivate"
  createdAt: string
  updatedAt: string
}

// Driver as returned by /users/all/drivers-with-details
export interface Driver {
  _id: string
  name: string
  email: string
  phone?: string
  emergencyContact?: string
  location?: string
  role: string
  avatar?: { url: string; public_id: string }
  driverDetails?: DriverDetails
  assignedVehicle?: Vehicle
  AssignedRoute?: Route
  license?: string
  status?: "active" | "deactivate"
  createdAt: string
  updatedAt: string
}

export type Session = "morning" | "afternoon" | "both"
export type PricePeriod = "per_trip" | "per_week" | "per_month" | "per_term"
export type RequestStatus = "pending" | "approved" | "rejected" | "waitlisted"

export interface School {
  _id: string
  name: string
  address?: string
  town?: string
  postcode?: string
  location?: { type: string; coordinates: number[] }
  isActive: boolean
  routeCount?: number
}

export interface RouteStop {
  _id?: string
  name: string
  address?: string
  location?: { type: string; coordinates: number[] }
  morningTime?: string
  afternoonTime?: string
  order: number
  isActive?: boolean
}

export interface SessionAvailability {
  enabled: boolean
  booked: number
  seatsLeft: number
}

export interface Route {
  _id: string
  routeName: string
  schoolId?: School | string | null
  driverId?: { _id: string; name: string; email?: string; phone?: string } | string | null
  vehicleId?: { _id: string; regNum: string; type: string; capacity: number } | string | null
  capacity: number
  morning?: { enabled: boolean; schoolArrivalTime?: string }
  afternoon?: { enabled: boolean; schoolDepartureTime?: string }
  pricing?: { morning: number; afternoon: number; both: number; period: PricePeriod }
  stops: RouteStop[]
  notes?: string
  isActive: boolean
  availability?: {
    capacity: number
    morning: SessionAvailability
    afternoon: SessionAvailability
    both: { enabled: boolean; seatsLeft: number }
    waitlisted: number
    pending?: number
  }
  prices?: { morning: number; afternoon: number; both: number; period: PricePeriod }
  // legacy
  routeType?: "pickup" | "dropoff"
  routeFare?: number
  routeTime?: string
  startLocation?: { name: string; location?: { type: string; coordinates: number[] } }
  endLocation?: { name: string; location?: { type: string; coordinates: number[] } }
  createdAt?: string
  updatedAt?: string
}

export interface RouteBooking {
  _id: string
  session: Session
  requestStatus: RequestStatus
  status: "inProgress" | "completed" | "cancelled"
  startDate?: string | null
  price: number
  pricePeriod?: PricePeriod
  rejectionReason?: string
  adminNote?: string
  approvedAt?: string | null
  waitlistedAt?: string | null
  createdAt: string
  child?: { _id: string; fullName: string; schoolName?: string; dateOfBirth?: string } | null
  parent?: { _id: string; name: string; email?: string; phone?: string; parentSetup?: { phoneNumber?: string } } | null
  school?: { _id: string; name: string; town?: string } | null
  route?: {
    _id: string
    routeName: string
    capacity: number
    driver?: { _id: string; name: string } | null
    vehicle?: { _id: string; regNum: string } | null
  } | null
  stop?: { _id: string; name: string; address?: string; morningTime?: string; afternoonTime?: string } | null
  seats?: { capacity: number; morningLeft: number; afternoonLeft: number } | null
}

export interface PickupRequest {
  _id: string
  parentId?: { _id: string; name: string; email?: string; phone?: string } | null
  childId?: { _id: string; fullName: string } | null
  schoolId?: { _id: string; name: string; town?: string } | null
  routeId?: { _id: string; routeName: string } | null
  session: Session
  address: string
  town: string
  postcode: string
  notes?: string
  status: "pending" | "approved" | "rejected"
  adminNote?: string
  createdAt: string
}

export interface JourneyPassenger {
  bookingId: string
  stopId?: string
  status: "waiting" | "boarded" | "dropped" | "absent"
  boardedAt?: string | null
  droppedAt?: string | null
  child?: { _id: string; fullName: string } | null
  parent?: { name: string; phone?: string } | null
}

export interface Journey {
  _id: string
  session: "morning" | "afternoon"
  serviceDate: string
  status: "in_progress" | "completed"
  startedAt: string
  endedAt?: string | null
  lastLocation?: { latitude: number; longitude: number; updatedAt: string } | null
  route: { _id: string; routeName: string }
  school?: { name: string } | null
  driver?: { _id: string; name: string } | null
  vehicle?: { regNum: string; type: string } | null
  stops: { _id: string; name: string; time?: string; order: number }[]
  passengers: JourneyPassenger[]
  issues: { _id: string; type: string; message: string; delayMinutes?: number; createdAt: string }[]
  totals: { total: number; boarded: number; dropped: number; absent: number }
}

export interface Parent {
  _id: string
  name: string
  email: string
  username: string
  phone?: string
  avatar?: {
    url: string
    public_id: string
  }
  emergencyContact?: string | number
  location?: string
  credit?: number | null
  fine?: number
  role: string
  parentSetupCompleted?: boolean
  parentSetup?: {
    firstNameOnId?: string
    lastNameOnId?: string
    dateOfBirth?: string
    phoneNumber?: string
    streetAddress?: string
    area?: string
    postcode?: string
    childProfiles?: ChildProfile[]
    termsAccepted?: boolean
  }
  createdAt: string
  updatedAt: string
}

export interface ChildProfile {
  _id?: string
  name: string
  schoolName: string
  relationship?: string
  dateOfBirth?: string
  avatarUrl?: string
}

export interface ChildInfo {
  _id: string
  userId: string
  fullName: string
  dateOfBirth?: string
  schoolName: string
  emergencyContactName: string
  emergencyContactNumber: string[]
  relationship?: string
  avatar?: { url: string; public_id: string }
  createdAt: string
  updatedAt: string
}

export interface Payment {
  _id: string
  orderId: string
  userId?: {
    _id: string
    name: string
    email: string
  } | string | null
  amount: number
  currency: string
  status: "completed" | "pending" | "failed"
  paymentMethod: string
  captureId?: string
  createdAt: string
  updatedAt: string
}

export interface User {
  _id: string
  name?: string
  email: string
  role: "admin" | "parent" | "driver"
  accessToken: string
  refreshToken: string
}

export interface ApiMeta {
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
}
