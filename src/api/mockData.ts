// Rich mock data for Dhillon Dhaba — provides instant offline demo mode
import {
  OutletResponseDto,
  OutletStatusDto,
  CategoryWithItemsDto,
  UserDto,
  AddressResponseDto,
  CartResponseDto,
  OrderDetailDto,
  PagedReviewsDto,
} from '../types';

export const mockOutlet: OutletResponseDto = {
  id: 1,
  name: 'Dhillon Dhaba — Grand Trunk Heritage',
  phone: '+91 98765 43210',
  address: 'GT Road, Near Phagwara Toll Plaza, National Highway 1',
  city: 'Jalandhar',
  pincode: '144401',
  latitude: 31.326,
  longitude: 75.5762,
  opensAt: '10:00',
  closesAt: '23:30',
  isDeliveryEnabled: true,
  isPickupEnabled: true,
  deliveryRadiusKm: 12.0,
  status: 'active',
  upiId: 'dhillondhaba@upi',
};

export const mockOutletStatus: OutletStatusDto = {
  outletId: 1,
  isOpen: true,
  reason: 'Serving fresh hot dhaba food',
  estimatedWaitMinutes: 30,
  opensAt: '10:00',
  closesAt: '23:30',
};

export const mockMenuCategories: CategoryWithItemsDto[] = [
  {
    id: 1,
    name: '🔥 Tandoori Starters',
    sortOrder: 1,
    items: [
      {
        id: 101,
        name: 'Amritsari Paneer Tikka',
        description: 'Cubes of fresh cottage cheese marinated in ajwain, tandoori spices and roasted over charcoal in clay tandoor.',
        imageUrl: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=600&auto=format&fit=crop&q=80',
        isVeg: true,
        spiceLevel: 'medium',
        basePrice: 280,
        tags: ['Bestseller', 'Tandoor Special'],
        variants: [
          { id: 1011, name: 'Half (4 Pcs)', price: 180, isDefault: false },
          { id: 1012, name: 'Full (8 Pcs)', price: 280, isDefault: true },
        ],
        addonGroups: [
          {
            id: 201,
            name: 'Choice of Chutney & Salad',
            isRequired: false,
            minSelect: 0,
            maxSelect: 2,
            options: [
              { id: 301, name: 'Extra Mint Dhaba Chutney', priceDelta: 20 },
              { id: 302, name: 'Lachha Pyaz & Green Chillies', priceDelta: 25 },
              { id: 303, name: 'Desi Butter Glaze', priceDelta: 30 },
            ],
          },
        ],
      },
      {
        id: 102,
        name: 'Dhaba Murgh Tikka',
        description: 'Boneless chicken cubes spiced with mustard oil, Kashmiri red chilli and roasted to tender perfection.',
        imageUrl: 'https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=600&auto=format&fit=crop&q=80',
        isVeg: false,
        spiceLevel: 'spicy',
        basePrice: 340,
        tags: ['Chef Recommended', 'Must Try'],
        variants: [
          { id: 1021, name: 'Regular (6 Pcs)', price: 240, isDefault: false },
          { id: 1022, name: 'Large (10 Pcs)', price: 340, isDefault: true },
        ],
        addonGroups: [
          {
            id: 202,
            name: 'Accompaniments',
            isRequired: false,
            minSelect: 0,
            maxSelect: 2,
            options: [
              { id: 304, name: 'Extra Mint Dip', priceDelta: 20 },
              { id: 305, name: 'Masala Sirka Onions', priceDelta: 30 },
            ],
          },
        ],
      },
      {
        id: 103,
        name: 'Tandoori Malai Soya Chaap',
        description: 'Rich creamy soya chaap skewers marinated in hung curd, cashew paste, cardamoms, and char-grilled.',
        imageUrl: 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=600&auto=format&fit=crop&q=80',
        isVeg: true,
        spiceLevel: 'mild',
        basePrice: 260,
        tags: ['Pure Veg', 'Rich & Creamy'],
        variants: [
          { id: 1031, name: 'Standard Portion', price: 260, isDefault: true },
        ],
        addonGroups: [],
      },
    ],
  },
  {
    id: 2,
    name: '🍛 Handi Curries & Dhabe Da Tadka',
    sortOrder: 2,
    items: [
      {
        id: 104,
        name: 'Dhillon Dal Makhani (24-hr Handi)',
        description: 'Black lentils slow cooked overnight on charcoal embers with fresh cream, tomatoes, and generous white makhan.',
        imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&auto=format&fit=crop&q=80',
        isVeg: true,
        spiceLevel: 'mild',
        basePrice: 260,
        tags: ['Signature Dish', 'Desi Ghee'],
        variants: [
          { id: 1041, name: 'Regular Handi (500ml)', price: 260, isDefault: true },
          { id: 1042, name: 'Family Handi (1000ml)', price: 460, isDefault: false },
        ],
        addonGroups: [
          {
            id: 203,
            name: 'Extra Toppings',
            isRequired: false,
            minSelect: 0,
            maxSelect: 2,
            options: [
              { id: 306, name: 'Extra White Butter (Safed Makhan)', priceDelta: 35 },
              { id: 307, name: 'Garlic Tadka Float', priceDelta: 25 },
            ],
          },
        ],
      },
      {
        id: 105,
        name: 'Punjabi Butter Chicken (Old Highway Recipe)',
        description: 'Tandoori chicken pieces simmered in velvety satin tomato sauce with fenugreek and butter.',
        imageUrl: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600&auto=format&fit=crop&q=80',
        isVeg: false,
        spiceLevel: 'medium',
        basePrice: 380,
        tags: ['Bestseller', 'Highway Legend'],
        variants: [
          { id: 1051, name: 'Half (with Bone)', price: 260, isDefault: false },
          { id: 1052, name: 'Full (with Bone)', price: 380, isDefault: true },
          { id: 1053, name: 'Boneless Special', price: 420, isDefault: false },
        ],
        addonGroups: [
          {
            id: 204,
            name: 'Custom Gravy Style',
            isRequired: false,
            minSelect: 0,
            maxSelect: 1,
            options: [
              { id: 308, name: 'Extra Spicy Dhaba Tadka', priceDelta: 20 },
              { id: 309, name: 'Extra Sweet Tomato Richness', priceDelta: 15 },
            ],
          },
        ],
      },
      {
        id: 106,
        name: 'Paneer Butter Masala',
        description: 'Soft cottage cheese cubes in aromatic makhani gravy enriched with butter and crushed kasuri methi.',
        imageUrl: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600&auto=format&fit=crop&q=80',
        isVeg: true,
        spiceLevel: 'medium',
        basePrice: 310,
        tags: ['Pure Veg', 'Family Favorite'],
        variants: [
          { id: 1061, name: 'Regular Portion', price: 310, isDefault: true },
        ],
        addonGroups: [],
      },
      {
        id: 107,
        name: 'Dhaba Kadhai Chicken',
        description: 'Chicken cooked in iron kadhai with bell peppers, coarse ground coriander, whole red chillies and tomato reduction.',
        imageUrl: 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=600&auto=format&fit=crop&q=80',
        isVeg: false,
        spiceLevel: 'spicy',
        basePrice: 370,
        tags: ['Spicy', 'Tadka Special'],
        variants: [
          { id: 1071, name: 'Half (4 Pcs)', price: 250, isDefault: false },
          { id: 1072, name: 'Full (8 Pcs)', price: 370, isDefault: true },
        ],
        addonGroups: [],
      },
    ],
  },
  {
    id: 3,
    name: '🍞 Tandoori Rotis & Amritsari Naans',
    sortOrder: 3,
    items: [
      {
        id: 108,
        name: 'Amritsari Chur Chur Naan Thali',
        description: 'Crispy flaky tandoori naan stuffed with spiced potato and paneer, crushed with desi ghee, served with chole & raita.',
        imageUrl: 'https://images.unsplash.com/photo-1505253758473-96b3d5eb926f?w=600&auto=format&fit=crop&q=80',
        isVeg: true,
        spiceLevel: 'medium',
        basePrice: 160,
        tags: ['Must Try', 'Chef Special'],
        variants: [
          { id: 1081, name: 'Aloo Pyaz Chur Chur', price: 140, isDefault: false },
          { id: 1082, name: 'Paneer Masala Chur Chur', price: 160, isDefault: true },
        ],
        addonGroups: [],
      },
      {
        id: 109,
        name: 'Garlic Butter Naan',
        description: 'Tandoor baked refined flour bread tossed with roasted chopped garlic, fresh coriander and butter.',
        imageUrl: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&auto=format&fit=crop&q=80',
        isVeg: true,
        spiceLevel: 'mild',
        basePrice: 75,
        tags: ['Tandoor'],
        variants: [
          { id: 1091, name: '1 Piece', price: 75, isDefault: true },
        ],
        addonGroups: [],
      },
      {
        id: 110,
        name: 'Desi Ghee Tandoori Roti',
        description: 'Whole wheat bread freshly baked in clay tandoor and brushed with authentic desi ghee.',
        imageUrl: 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=600&auto=format&fit=crop&q=80',
        isVeg: true,
        spiceLevel: 'mild',
        basePrice: 25,
        tags: ['Whole Wheat'],
        variants: [
          { id: 1101, name: '1 Piece', price: 25, isDefault: true },
        ],
        addonGroups: [],
      },
    ],
  },
  {
    id: 4,
    name: '🍚 Biryani & Chawal',
    sortOrder: 4,
    items: [
      {
        id: 111,
        name: 'Dhaba Dum Chicken Biryani',
        description: 'Long grain basmati rice and marinated chicken cooked on dum with whole spices, served with burani raita.',
        imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop&q=80',
        isVeg: false,
        spiceLevel: 'spicy',
        basePrice: 320,
        tags: ['Dum Cooked', 'Served with Raita'],
        variants: [
          { id: 1111, name: 'Regular Box', price: 320, isDefault: true },
        ],
        addonGroups: [
          {
            id: 205,
            name: 'Sides',
            isRequired: false,
            minSelect: 0,
            maxSelect: 2,
            options: [
              { id: 310, name: 'Extra Boondi Raita', priceDelta: 40 },
              { id: 311, name: 'Salan Gravy', priceDelta: 30 },
            ],
          },
        ],
      },
      {
        id: 112,
        name: 'Desi Ghee Jeera Rice',
        description: 'Aromatic basmati rice tempered with cumin seeds and desi ghee.',
        imageUrl: 'https://images.unsplash.com/photo-1539136788836-5699e78bfc75?w=600&auto=format&fit=crop&q=80',
        isVeg: true,
        spiceLevel: 'mild',
        basePrice: 150,
        tags: ['Basmati'],
        variants: [
          { id: 1121, name: 'Full Portion', price: 150, isDefault: true },
        ],
        addonGroups: [],
      },
    ],
  },
  {
    id: 5,
    name: '🥤 Patiala Lassi & Desserts',
    sortOrder: 5,
    items: [
      {
        id: 113,
        name: 'Amritsari Patiala Meethi Lassi',
        description: 'Churned thick fresh yogurt sweetened with sugar, topped with pure thick malai layer in earthen kulhad.',
        imageUrl: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600&auto=format&fit=crop&q=80',
        isVeg: true,
        spiceLevel: 'mild',
        basePrice: 90,
        tags: ['Super Hit', 'Kulhad Special'],
        variants: [
          { id: 1131, name: 'Regular Glass (350ml)', price: 90, isDefault: true },
          { id: 1132, name: 'Patiala Jumbo (500ml)', price: 130, isDefault: false },
        ],
        addonGroups: [],
      },
      {
        id: 114,
        name: 'Hot Gulab Jamun with Rabri',
        description: '2 pcs of melt-in-mouth mawa gulab jamuns immersed in saffron syrup, served hot with creamy rabri.',
        imageUrl: 'https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?w=600&auto=format&fit=crop&q=80',
        isVeg: true,
        spiceLevel: 'mild',
        basePrice: 110,
        tags: ['Dessert', 'Desi Sweet'],
        variants: [
          { id: 1141, name: '2 Pieces with Rabri', price: 110, isDefault: true },
        ],
        addonGroups: [],
      },
    ],
  },
];

export const mockAdminUser: UserDto = {
  id: 1,
  phone: '9876543210',
  name: 'Kamal Dhillon',
  email: 'kamal@dhillondhaba.com',
  role: 'admin',
  profileComplete: true,
};

export const mockCustomerUser: UserDto = {
  id: 102,
  phone: '9834567890',
  name: 'Simran Kaur',
  email: 'simran@example.com',
  role: 'customer',
  profileComplete: true,
};

export let activeMockUser: UserDto = { ...mockCustomerUser };

export function setActiveMockUser(user: UserDto) {
  activeMockUser = { ...user };
}

export function getActiveMockUser(): UserDto {
  return activeMockUser;
}

export const mockUser: UserDto = activeMockUser;

export const mockAddresses: AddressResponseDto[] = [
  {
    id: 1,
    label: 'Home',
    line1: 'Flat 402, Royal Palms Residency',
    line2: 'Model Town Ext, Near Gurudwara',
    city: 'Jalandhar',
    state: 'Punjab',
    pincode: '144003',
    latitude: 31.315,
    longitude: 75.58,
    isDefault: true,
  },
  {
    id: 2,
    label: 'Office',
    line1: 'SCO 24, Cyber Park',
    line2: 'GT Road Phase 2',
    city: 'Jalandhar',
    state: 'Punjab',
    pincode: '144001',
    latitude: 31.328,
    longitude: 75.592,
    isDefault: false,
  },
];

export const mockActiveOrder: OrderDetailDto = {
  id: 501,
  orderNumber: 'DHL-20261109-88',
  status: 'preparing',
  orderType: 'delivery',
  outletId: 1,
  items: [
    {
      id: 901,
      itemId: 104,
      itemName: 'Dhillon Dal Makhani (24-hr Handi)',
      variantId: 1041,
      variantName: 'Regular Handi (500ml)',
      quantity: 1,
      unitPrice: 295,
      addons: [{ id: 306, name: 'Extra White Butter', priceDelta: 35 }],
      subtotal: 295,
    },
    {
      id: 902,
      itemId: 109,
      itemName: 'Garlic Butter Naan',
      variantId: 1091,
      variantName: '1 Piece',
      quantity: 2,
      unitPrice: 75,
      addons: [],
      subtotal: 150,
    },
    {
      id: 903,
      itemId: 113,
      itemName: 'Amritsari Patiala Meethi Lassi',
      variantId: 1131,
      variantName: 'Regular Glass (350ml)',
      quantity: 1,
      unitPrice: 90,
      addons: [],
      subtotal: 90,
    },
  ],
  itemTotal: 535,
  deliveryFee: 40,
  packagingFee: 20,
  taxes: 26.75,
  discountAmount: 50,
  totalAmount: 571.75,
  appliedCouponCode: 'WELCOME50',
  paymentMethod: 'online',
  paymentStatus: 'success',
  deliveryAddressLine1: 'Flat 402, Royal Palms Residency',
  deliveryAddressLine2: 'Model Town Ext',
  deliveryCity: 'Jalandhar',
  deliveryState: 'Punjab',
  deliveryPincode: '144003',
  specialInstructions: 'Please send extra pickled green chillies.',
  placedAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
  estimatedDeliveryTime: new Date(Date.now() + 20 * 60 * 1000).toISOString(),
  statusHistory: [
    { status: 'placed', changedAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(), note: 'Order placed by customer' },
    { status: 'confirmed', changedAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(), note: 'Dhaba kitchen accepted order' },
    { status: 'preparing', changedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(), note: 'Chef is preparing fresh dishes in tandoor' },
  ],
};

export const mockPastOrders: OrderDetailDto[] = [
  {
    id: 489,
    orderNumber: 'DHL-20261102-12',
    status: 'delivered',
    orderType: 'delivery',
    outletId: 1,
    items: [
      {
        id: 881,
        itemId: 105,
        itemName: 'Punjabi Butter Chicken',
        variantId: 1052,
        variantName: 'Full (with Bone)',
        quantity: 1,
        unitPrice: 380,
        addons: [],
        subtotal: 380,
      },
      {
        id: 882,
        itemId: 108,
        itemName: 'Amritsari Chur Chur Naan Thali',
        variantId: 1082,
        variantName: 'Paneer Masala Chur Chur',
        quantity: 2,
        unitPrice: 160,
        addons: [],
        subtotal: 320,
      },
    ],
    itemTotal: 700,
    deliveryFee: 40,
    packagingFee: 20,
    taxes: 35,
    discountAmount: 100,
    totalAmount: 695,
    appliedCouponCode: 'MAKHAN100',
    paymentMethod: 'cod',
    paymentStatus: 'success',
    deliveryAddressLine1: 'Flat 402, Royal Palms Residency',
    deliveryCity: 'Jalandhar',
    deliveryState: 'Punjab',
    deliveryPincode: '144003',
    placedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    deliveredAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000 + 35 * 60 * 1000).toISOString(),
    statusHistory: [
      { status: 'placed', changedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString() },
      { status: 'delivered', changedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000 + 35 * 60 * 1000).toISOString(), note: 'Delivered at doorstep' },
    ],
  },
];

export const mockReviews: PagedReviewsDto = {
  summary: {
    averageRating: 4.8,
    averageFoodRating: 4.9,
    averageDeliveryRating: 4.7,
    totalReviews: 384,
  },
  reviews: [
    {
      id: 1,
      orderId: 489,
      reviewerName: 'Gurpreet S.',
      rating: 5,
      foodRating: 5,
      deliveryRating: 5,
      comment: 'Best Dal Makhani in all of Jalandhar! Pure highway dhaba taste with real safed makhan.',
      createdAt: '2026-11-04T19:30:00Z',
    },
    {
      id: 2,
      orderId: 462,
      reviewerName: 'Simran K.',
      rating: 5,
      foodRating: 5,
      deliveryRating: 4,
      comment: 'Chur Chur Naan was crispy and fresh even upon delivery. Highly recommended!',
      createdAt: '2026-11-01T21:15:00Z',
    },
  ],
  page: 1,
  pageSize: 10,
  totalCount: 384,
  totalPages: 39,
};

export const availableCoupons = [
  {
    code: 'WELCOME50',
    title: '50% OFF up to ₹100',
    description: 'Special welcome offer on your first dhaba orders',
    minOrder: 199,
    discountPercentage: 50,
    maxDiscount: 100,
  },
  {
    code: 'MAKHAN100',
    title: 'Flat ₹100 OFF',
    description: 'Valid on grand family orders above ₹499',
    minOrder: 499,
    flatDiscount: 100,
  },
  {
    code: 'FREEDELIVERY',
    title: 'Free Delivery',
    description: 'Zero delivery charges on orders above ₹299',
    minOrder: 299,
    waiveDelivery: true,
  },
];

