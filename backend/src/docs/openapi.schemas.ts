import {
  BookingSource,
  BookingStatus,
  ChatSender,
  NotificationType,
  PaymentMethod,
  PaymentStatus,
  ReportStatus,
  UserRole,
  UserStatus,
  VenueStatus,
} from '@/common/enums.js';

const nullableString = { type: 'string', nullable: true };
const nullableId = { type: 'integer', minimum: 1, nullable: true };
const dateTime = { type: 'string', format: 'date-time', nullable: true };
const time = { type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d(:[0-5]\\d)?$' };
const phone = { type: 'string', pattern: '^(0\\d{9}|\\+84\\d{9})$', example: '0901234567' };
const loginPhone = {
  oneOf: [phone, { type: 'string', const: 'admin' }],
  description: 'Use a Vietnamese mobile number or the seeded admin login alias "admin".',
};
const loginPassword = {
  type: 'string',
  minLength: 1,
  maxLength: 72,
  format: 'password',
  writeOnly: true,
};

const userWritable = {
  fullName: { type: 'string', minLength: 1, maxLength: 100 },
  phone,
  password: { type: 'string', minLength: 6, maxLength: 72, format: 'password', writeOnly: true },
  role: { type: 'string', enum: Object.values(UserRole) },
  status: { type: 'string', enum: Object.values(UserStatus) },
  avatarUrl: nullableString,
  fcmToken: { ...nullableString, writeOnly: true },
};

const venueWritable = {
  ownerId: { type: 'integer', minimum: 1 },
  name: { type: 'string', minLength: 1, maxLength: 150 },
  address: { type: 'string', minLength: 1, maxLength: 255 },
  district: { type: 'string', minLength: 1, maxLength: 100 },
  city: { type: 'string', minLength: 1, maxLength: 100 },
  phone: { type: 'string', maxLength: 20, nullable: true },
  description: nullableString,
  coverImageUrl: nullableString,
  weekendSurcharge: { type: 'integer', minimum: 0, default: 0 },
  bankName: { type: 'string', maxLength: 100, nullable: true },
  bankAccountNo: { type: 'string', maxLength: 50, nullable: true },
  bankAccountHolder: { type: 'string', maxLength: 100, nullable: true },
  bankQrImageUrl: nullableString,
  amenityIds: {
    type: 'array',
    uniqueItems: true,
    items: { type: 'integer', minimum: 1 },
  },
};

const createVenuePriceRuleInput = {
  type: 'object',
  required: ['label', 'startTime', 'endTime', 'pricePerHour'],
  properties: {
    label: { type: 'string', enum: ['Giờ thường', 'Giờ cao điểm'] },
    startTime: time,
    endTime: time,
    pricePerHour: { type: 'integer', minimum: 0 },
  },
};

const bookingWritable = {
  courtId: { type: 'integer', minimum: 1 },
  playerId: { ...nullableId, description: 'Owner/admin only. Players are always the authenticated user.' },
  createdBy: { type: 'integer', minimum: 1, description: 'Ignored; taken from the access token.' },
  source: { type: 'string', enum: Object.values(BookingSource), description: 'Owner/admin only; players are always "app".' },
  contactName: { type: 'string', minLength: 1, maxLength: 100 },
  contactPhone: phone,
  bookingDate: { type: 'string', format: 'date', example: '2026-11-20' },
  startTime: { ...time, example: '18:00' },
  endTime: { ...time, example: '20:00' },
  totalAmount: { type: 'integer', minimum: 0, description: 'VND. Must match the server-calculated total.' },
  status: { type: 'string', enum: Object.values(BookingStatus), description: 'Owner/admin only; players always start as "pending".' },
  paymentMethod: { type: 'string', enum: Object.values(PaymentMethod), description: 'Players use "bank_transfer" in v1.' },
  paymentStatus: { type: 'string', enum: Object.values(PaymentStatus), description: 'Players must use "pending_verification" when reporting a transfer.' },
  proofImageUrl: { ...nullableString, description: 'Not used by players in v1.' },
  holdExpiresAt: { ...dateTime, description: 'Server-owned five-minute checkout hold. The player booking stays selected until a transfer is reported.' },
};

export const openApiSchemas = {
  Error: {
    type: 'object',
    required: ['message'],
    properties: {
      message: { type: 'string' },
      details: { nullable: true },
    },
  },
  PaginationMeta: {
    type: 'object',
    required: ['page', 'limit', 'total', 'totalPages'],
    properties: {
      page: { type: 'integer' },
      limit: { type: 'integer' },
      total: { type: 'integer' },
      totalPages: { type: 'integer' },
    },
  },
  User: {
    type: 'object',
    required: ['id', 'fullName', 'phone', 'role', 'status', 'createdAt', 'updatedAt'],
    properties: {
      id: { type: 'integer' },
      fullName: userWritable.fullName,
      phone,
      role: userWritable.role,
      status: userWritable.status,
      avatarUrl: nullableString,
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },
  RegisterInput: {
    type: 'object',
    required: ['fullName', 'phone', 'password'],
    properties: {
      fullName: userWritable.fullName,
      phone,
      password: userWritable.password,
      role: { type: 'string', enum: [UserRole.PLAYER, UserRole.OWNER] },
      avatarUrl: userWritable.avatarUrl,
      fcmToken: userWritable.fcmToken,
    },
  },
  LoginInput: {
    type: 'object',
    required: ['phone', 'password'],
    properties: { phone: loginPhone, password: loginPassword },
  },
  UpdateMyProfileInput: {
    type: 'object',
    minProperties: 1,
    properties: {
      fullName: userWritable.fullName,
      phone,
    },
  },
  AuthResponse: {
    type: 'object',
    required: ['token', 'user'],
    properties: {
      token: { type: 'string' },
      user: { $ref: '#/components/schemas/User' },
    },
  },
  CreateUserInput: {
    type: 'object',
    required: ['fullName', 'phone', 'password'],
    properties: userWritable,
  },
  UpdateUserInput: { type: 'object', properties: userWritable },
  Amenity: {
    type: 'object',
    required: ['id', 'name'],
    properties: { id: { type: 'integer' }, name: { type: 'string', maxLength: 100 } },
  },
  CreateAmenityInput: {
    type: 'object',
    required: ['name'],
    properties: { name: { type: 'string', minLength: 1, maxLength: 100 } },
  },
  UpdateAmenityInput: {
    type: 'object',
    properties: { name: { type: 'string', minLength: 1, maxLength: 100 } },
  },
  Venue: {
    type: 'object',
    required: ['id', 'ownerId', 'name', 'address', 'district', 'city', 'status'],
    properties: {
      id: { type: 'integer' },
      ...Object.fromEntries(
        Object.entries(venueWritable).filter(([key]) => key !== 'amenityIds'),
      ),
      // latitude/longitude kept in DB for legacy rows but omitted from create/update contract.
      latitude: { type: 'number', minimum: -90, maximum: 90, nullable: true },
      longitude: { type: 'number', minimum: -180, maximum: 180, nullable: true },
      status: { type: 'string', enum: Object.values(VenueStatus) },
      reviewedBy: nullableId,
      reviewedAt: dateTime,
      reviewNote: { type: 'string', maxLength: 500, nullable: true },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
      owner: { $ref: '#/components/schemas/User' },
      amenities: { type: 'array', items: { $ref: '#/components/schemas/Amenity' } },
      courts: { type: 'array', items: { $ref: '#/components/schemas/Court' } },
      operatingHours: { type: 'array', items: { $ref: '#/components/schemas/OperatingHour' } },
      priceRules: { type: 'array', items: { $ref: '#/components/schemas/PriceRule' } },
    },
  },
  CreateVenueInput: {
    type: 'object',
    required: ['name', 'address', 'district', 'city', 'courtCount', 'priceRules'],
    properties: {
      ...venueWritable,
      courtCount: {
        type: 'integer',
        minimum: 1,
        maximum: 100,
        description: 'Number of courts to create with the venue; not stored on the venue row.',
      },
      priceRules: {
        type: 'array',
        minItems: 2,
        maxItems: 2,
        items: createVenuePriceRuleInput,
        description: 'Exactly two adjacent pricing windows: Giờ thường then Giờ cao điểm.',
      },
    },
  },
  UpdateVenueInput: {
    type: 'object',
    properties: Object.fromEntries(Object.entries(venueWritable).filter(([key]) => key !== 'ownerId')),
  },
  ReviewVenueInput: {
    type: 'object',
    required: ['status', 'reviewedBy'],
    properties: {
      status: { type: 'string', enum: Object.values(VenueStatus) },
      reviewedBy: { type: 'integer', minimum: 1 },
      reviewNote: { type: 'string', maxLength: 500, nullable: true },
    },
  },
  OwnerVenueStatusItem: {
    type: 'object',
    required: ['id', 'name', 'status', 'updatedAt'],
    properties: {
      id: { type: 'integer' },
      name: { type: 'string' },
      status: { type: 'string', enum: Object.values(VenueStatus) },
      reviewNote: { type: 'string', nullable: true },
      reviewedAt: dateTime,
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },
  OwnerVenuesResponse: {
    type: 'object',
    required: ['data'],
    properties: {
      data: { type: 'array', items: { $ref: '#/components/schemas/OwnerVenueStatusItem' } },
    },
  },
  AmenityIdsInput: {
    type: 'object',
    required: ['amenityIds'],
    properties: { amenityIds: venueWritable.amenityIds },
  },
  Court: {
    type: 'object',
    required: ['id', 'venueId', 'name', 'isActive'],
    properties: {
      id: { type: 'integer' },
      venueId: { type: 'integer' },
      name: { type: 'string' },
      isActive: { type: 'boolean' },
    },
  },
  CreateCourtInput: {
    type: 'object',
    required: ['venueId', 'name'],
    properties: {
      venueId: { type: 'integer', minimum: 1 },
      name: { type: 'string', minLength: 1, maxLength: 100 },
      isActive: { type: 'boolean', default: true },
    },
  },
  UpdateCourtInput: {
    type: 'object',
    properties: {
      name: { type: 'string', minLength: 1, maxLength: 100 },
      isActive: { type: 'boolean' },
    },
  },
  OperatingHour: {
    type: 'object',
    required: ['venueId', 'dayOfWeek', 'isOpen'],
    properties: {
      venueId: { type: 'integer' },
      dayOfWeek: { type: 'integer', minimum: 0, maximum: 6 },
      isOpen: { type: 'boolean' },
      openTime: { ...time, nullable: true },
      closeTime: { ...time, nullable: true },
    },
  },
  UpsertOperatingHourInput: {
    type: 'object',
    properties: {
      isOpen: { type: 'boolean', default: true },
      openTime: { ...time, nullable: true },
      closeTime: { ...time, nullable: true },
    },
  },
  ReplaceOperatingHoursInput: {
    type: 'object',
    required: ['hours'],
    properties: {
      hours: {
        type: 'array',
        maxItems: 7,
        items: {
          allOf: [
            { $ref: '#/components/schemas/UpsertOperatingHourInput' },
            {
              type: 'object',
              required: ['dayOfWeek'],
              properties: { dayOfWeek: { type: 'integer', minimum: 0, maximum: 6 } },
            },
          ],
        },
      },
    },
  },
  PriceRule: {
    type: 'object',
    required: ['id', 'venueId', 'label', 'startTime', 'endTime', 'pricePerHour'],
    properties: {
      id: { type: 'integer' },
      venueId: { type: 'integer' },
      label: { type: 'string' },
      startTime: time,
      endTime: time,
      pricePerHour: { type: 'integer', minimum: 0 },
    },
  },
  CreatePriceRuleInput: {
    type: 'object',
    required: ['venueId', 'label', 'startTime', 'endTime', 'pricePerHour'],
    properties: {
      venueId: { type: 'integer', minimum: 1 },
      label: { type: 'string', minLength: 1, maxLength: 100 },
      startTime: time,
      endTime: time,
      pricePerHour: { type: 'integer', minimum: 0 },
    },
  },
  UpdatePriceRuleInput: {
    type: 'object',
    properties: {
      label: { type: 'string', minLength: 1, maxLength: 100 },
      startTime: time,
      endTime: time,
      pricePerHour: { type: 'integer', minimum: 0 },
    },
  },
  Favorite: {
    type: 'object',
    required: ['userId', 'venueId', 'createdAt'],
    properties: {
      userId: { type: 'integer' },
      venueId: { type: 'integer' },
      venue: { $ref: '#/components/schemas/Venue' },
      createdAt: { type: 'string', format: 'date-time' },
    },
  },
  CreateFavoriteInput: {
    type: 'object',
    required: ['userId', 'venueId'],
    properties: {
      userId: { type: 'integer', minimum: 1 },
      venueId: { type: 'integer', minimum: 1 },
    },
  },
  Booking: {
    type: 'object',
    required: ['id', 'code', 'courtId', 'createdBy', 'bookingDate', 'startTime', 'endTime'],
    properties: {
      id: { type: 'integer' },
      code: { type: 'string' },
      ...bookingWritable,
      hasPaymentProof: { type: 'boolean' },
      paidAt: dateTime,
      cancelReason: { type: 'string', maxLength: 255, nullable: true },
      cancelledBy: nullableId,
      confirmedAt: dateTime,
      cancelledAt: dateTime,
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },
  CreateBookingInput: {
    type: 'object',
    required: [
      'courtId',
      'contactName',
      'contactPhone',
      'bookingDate',
      'startTime',
      'endTime',
      'totalAmount',
    ],
    properties: bookingWritable,
  },
  UpdateBookingInput: {
    type: 'object',
    description: 'Owner/admin use. Players may only send PaymentClaimInput.',
    properties: {
      ...Object.fromEntries(Object.entries(bookingWritable).filter(([key]) => key !== 'createdBy')),
      cancelReason: { type: 'string', maxLength: 255, nullable: true },
      cancelledBy: nullableId,
    },
  },
  PaymentClaimInput: {
    type: 'object',
    required: ['paymentStatus', 'proofId'],
    additionalProperties: false,
    properties: {
      proofId: { type: 'string', format: 'uuid' },
      paymentStatus: { type: 'string', enum: [PaymentStatus.PENDING_VERIFICATION] },
    },
  },
  VenueAvailability: {
    type: 'object',
    required: ['venueId', 'date', 'isOpen', 'courts'],
    properties: {
      venueId: { type: 'integer', minimum: 1 },
      date: { type: 'string', format: 'date' },
      isOpen: { type: 'boolean' },
      openTime: { ...time, nullable: true },
      closeTime: { ...time, nullable: true },
      courts: {
        type: 'array',
        items: {
          type: 'object',
          required: ['id', 'name', 'occupiedRanges', 'heldRanges', 'checkoutRanges'],
          properties: {
            id: { type: 'integer', minimum: 1 },
            name: { type: 'string' },
            occupiedRanges: {
              type: 'array',
              description: 'Player bookings after transfer is reported plus owner-entered bookings; no customer details or booking codes.',
              items: {
                type: 'object',
                required: ['startTime', 'endTime'],
                properties: { startTime: time, endTime: time },
              },
            },
            heldRanges: {
              type: 'array',
              description: 'Temporary player selections and unpaid checkout holds; no player data.',
              items: {
                type: 'object',
                required: ['startTime', 'endTime'],
                properties: { startTime: time, endTime: time },
              },
            },
            checkoutRanges: {
              type: 'array',
              description: 'Unpaid player booking holds. These remain in the selected state until the player reports a transfer.',
              items: {
                type: 'object',
                required: ['startTime', 'endTime'],
                properties: { startTime: time, endTime: time },
              },
            },
          },
        },
      },
    },
  },
  BookingHold: {
    type: 'object',
    required: ['id', 'playerId', 'courtId', 'bookingDate', 'startTime', 'endTime', 'expiresAt'],
    properties: {
      id: { type: 'integer' },
      playerId: { type: 'integer' },
      courtId: { type: 'integer' },
      bookingDate: { type: 'string', format: 'date' },
      startTime: time,
      endTime: time,
      expiresAt: { type: 'string', format: 'date-time' },
    },
  },
  BookingHoldNullable: {
    type: 'object',
    nullable: true,
    allOf: [{ $ref: '#/components/schemas/BookingHold' }],
  },
  SelectBookingHoldInput: {
    type: 'object',
    required: ['courtId', 'bookingDate', 'startTime', 'endTime'],
    properties: {
      courtId: { type: 'integer', minimum: 1 },
      bookingDate: { type: 'string', format: 'date' },
      startTime: time,
      endTime: time,
    },
  },
  Notification: {
    type: 'object',
    required: ['id', 'userId', 'type', 'title', 'body', 'isRead', 'createdAt'],
    properties: {
      id: { type: 'integer' },
      userId: { type: 'integer' },
      type: { type: 'string', enum: Object.values(NotificationType) },
      title: { type: 'string' },
      body: { type: 'string' },
      bookingId: nullableId,
      chatThreadId: nullableId,
      isRead: { type: 'boolean' },
      createdAt: { type: 'string', format: 'date-time' },
    },
  },
  CreateNotificationInput: {
    type: 'object',
    required: ['userId', 'type', 'title', 'body'],
    properties: {
      userId: { type: 'integer', minimum: 1 },
      type: { type: 'string', enum: Object.values(NotificationType) },
      title: { type: 'string', minLength: 1, maxLength: 200 },
      body: { type: 'string', minLength: 1 },
      bookingId: nullableId,
      chatThreadId: nullableId,
      isRead: { type: 'boolean' },
    },
  },
  UpdateNotificationInput: {
    type: 'object',
    properties: {
      type: { type: 'string', enum: Object.values(NotificationType) },
      title: { type: 'string', minLength: 1, maxLength: 200 },
      body: { type: 'string', minLength: 1 },
      bookingId: nullableId,
      chatThreadId: nullableId,
      isRead: { type: 'boolean' },
    },
  },
  ChatMessage: {
    type: 'object',
    required: ['id', 'threadId', 'sender', 'text', 'createdAt', 'readAt'],
    properties: {
      id: { type: 'string', example: '42' },
      threadId: { type: 'string', example: '7' },
      sender: { type: 'string', enum: Object.values(ChatSender) },
      text: { type: 'string' },
      createdAt: { type: 'string', format: 'date-time' },
      readAt: { ...dateTime, description: 'Set once the other side has read the message' },
    },
  },
  ChatThread: {
    type: 'object',
    required: ['id', 'venueId', 'venueName', 'playerId', 'playerName', 'unreadCount', 'muted', 'updatedAt', 'createdAt'],
    properties: {
      id: { type: 'string', example: '7' },
      venueId: { type: 'integer' },
      venueName: { type: 'string' },
      venuePhone: nullableString,
      venueCoverImageUrl: nullableString,
      playerId: { type: 'integer' },
      playerName: { type: 'string' },
      playerPhone: nullableString,
      playerAvatarUrl: nullableString,
      booking: {
        type: 'object',
        nullable: true,
        required: ['id', 'code', 'label', 'status'],
        properties: {
          id: { type: 'integer' },
          code: { type: 'string' },
          label: { type: 'string', example: '18:00–20:00 · 07/01/2030 · Sân 2' },
          status: { type: 'string', enum: Object.values(BookingStatus) },
        },
      },
      lastMessage: { allOf: [{ $ref: '#/components/schemas/ChatMessage' }], nullable: true },
      unreadCount: { type: 'integer', description: 'Unread messages from the other side (0 for admins)' },
      muted: { type: 'boolean', description: 'Whether the caller muted chat notifications' },
      updatedAt: { type: 'string', format: 'date-time', description: 'Time of the last message' },
      createdAt: { type: 'string', format: 'date-time' },
    },
  },
  OpenChatThreadInput: {
    type: 'object',
    required: ['venueId'],
    properties: {
      venueId: { type: 'integer', minimum: 1 },
      playerId: { ...nullableId, description: 'Venue owners only; players are always themselves' },
      bookingId: { ...nullableId, description: 'Booking shown as a card on top of the thread' },
    },
  },
  SendChatMessageInput: {
    type: 'object',
    required: ['text'],
    properties: { text: { type: 'string', minLength: 1, maxLength: 2000 } },
  },
  ChatThreadSettingsInput: {
    type: 'object',
    required: ['muted', 'hidden'],
    properties: { muted: { type: 'boolean' }, hidden: { type: 'boolean' } },
  },
  ReadAllNotificationsInput: {
    type: 'object',
    required: ['userId'],
    properties: { userId: { type: 'integer', minimum: 1 } },
  },
  Report: {
    type: 'object',
    required: ['id', 'reporterId', 'content', 'status', 'createdAt'],
    properties: {
      id: { type: 'integer' },
      reporterId: { type: 'integer' },
      bookingId: nullableId,
      venueId: nullableId,
      content: { type: 'string' },
      status: { type: 'string', enum: Object.values(ReportStatus) },
      handledBy: nullableId,
      adminNote: nullableString,
      createdAt: { type: 'string', format: 'date-time' },
      resolvedAt: dateTime,
    },
  },
  CreateReportInput: {
    type: 'object',
    required: ['content'],
    properties: {
      reporterId: { type: 'integer', minimum: 1 },
      bookingId: nullableId,
      venueId: nullableId,
      content: { type: 'string', minLength: 1 },
    },
  },
  UpdateReportInput: {
    type: 'object',
    properties: {
      content: { type: 'string', minLength: 1 },
      status: { type: 'string', enum: Object.values(ReportStatus) },
      handledBy: nullableId,
      adminNote: nullableString,
    },
  },
};
