export default {
  common: {
    apply: 'Apply',
    back: 'Back',
    cancel: 'Cancel',
    confirm: 'Confirm',
    loading: 'Loading...',
    remove: 'Remove',
    save: 'Save',
    saving: 'Saving...',
    select: 'Select',
    total: 'Total',
  },

  nav: {
    home: 'Home',
    cart: 'Cart',
    cartCountOne: '1 item in cart',
    cartCount: '{count} items in cart',
    contact: 'Contact',
    login: 'Log in',
    admin: 'Admin',
    insights: 'Insights',
    settings: 'Settings',
  },

  home: {
    loading: 'Loading products...',
    loadingMore: 'Loading more...',

    // The first screen. The promises are assembled from store_settings, so a
    // shop that does not deliver never claims to.
    heroTitle: 'This week’s offers',
    heroSubtitle: 'Order on WhatsApp and collect today, or have it delivered.',
    promisesLabel: 'What this shop offers',
    promisePickup: 'Collect in store',
    promiseDelivery: 'Home delivery',
    promiseDeliveryCity: 'Delivery in {city}',
    promiseDeliveryCities: 'Delivery to {count} towns',
    promiseFreeDelivery: 'Free delivery',
    promiseMinOrder: 'Minimum order {amount}',

    // Result count. The total comes from the API; "ending this week" only
    // appears once the whole list is loaded and can honestly be counted.
    countOne: '1 offer',
    count: '{count} offers',
    countEndingSoonOne: '1 ends this week',
    countEndingSoon: '{count} end this week',

    // List states, for when there is no grid to show. "Empty" and "failed"
    // need different words: to a customer, "the shop has no offers" and "the
    // server did not answer" call for different things - wait, or try again.
    // A failure never shows the error's technical message.
    emptyTitle: 'No offers running right now',
    emptyHint: 'New offers appear here as soon as they are published.',
    errorTitle: 'We couldn’t load the offers',
    errorHint: 'Check your connection and try again.',
    loadMoreFailed: 'We couldn’t load more offers.',
    retry: 'Try again',
  },

  product: {
    add: 'Add',
    imageAlt: 'Photo of {name}',

    // The end date only. The start decides nothing for someone looking at it:
    // the offer is live, and what matters is how long it stays that way.
    validity: 'Valid until {to}',
    saved: 'save {amount}',
    requiresPrescription: 'Prescription required',

    // Countdown carried by a promotion in its final week. daysLeft is only ever
    // reached with two days or more, so it needs no singular form.
    endingToday: 'Last day',
    endingTomorrow: 'Ends tomorrow',
    daysLeft: '{count} days left',
  },

  filters: {
    search: 'Search',
    searchPlaceholder: 'Product name',
    category: 'Category',
    allCategories: 'All',
    minPrice: 'Min price',
    maxPrice: 'Max price',
    sort: 'Sort',
    more: 'More filters',
    clear: 'Clear',
    noResults: 'No offers match those filters.',
    sortOption: {
      endingSoon: 'Ending soon',
      priceAsc: 'Lowest price',
      priceDesc: 'Highest price',
      newest: 'Newest',
      name: 'Name',
    },
  },

  cart: {
    title: 'My cart',
    empty: 'Your cart is empty.',
    backToStore: 'Back to the shop',
    summary: 'Summary',
    fulfillment: 'Fulfilment',
    pickup: 'Pick-up in store',
    delivery: 'Delivery',
    minimumForDelivery: 'Minimum order for delivery: {amount}',
    products: 'Products',
    deliveryFee: 'Delivery',
    continue: 'Continue',
    increase: 'Increase quantity',
    decrease: 'Decrease quantity',
    prescriptionNotice:
      'Some items need a prescription. Have it with you at collection or delivery.',
  },

  // The model names these generically — businessNumber holds a CNPJ in Brazil
  // and an NZBN here. The market's own term belongs in the translation.
  footer: {
    businessNumber: 'NZBN {value}',
    technicalManager: 'Responsible pharmacist: {name}',
    technicalManagerLicensed: 'Responsible pharmacist: {name} — {license}',
  },

  checkout: {
    title: 'Checkout',
    paymentMethod: 'Payment method',
    onDelivery: 'On delivery',
    pix: 'Bank transfer',
    creditCard: 'Credit card',
    debitCard: 'Debit card',
    cash: 'Cash',
    changeFor: 'Change needed for how much?',
    afterHoursNotice: 'Orders placed after 6pm are delivered the next day.',
    customerData: 'Your details',
    fullName: 'Full name',
    fullNamePlaceholder: 'Enter your full name',
    taxId: 'Tax ID',
    taxIdPlaceholder: '000.000.000-00',
    deliveryAddress: 'Delivery address',
    street: 'Street',
    number: 'Number',
    neighborhood: 'Suburb',
    postalCode: 'Postcode',
    complement: 'Additional details',
    city: 'City',
    paymentInvalid: 'Please choose a valid payment method.',
    orderSummary: 'Order summary',
    confirmOrder: 'Place order',
    confirmBody: 'Send this order? (Confirm, then send the WhatsApp message that opens.)',
    nameInvalid: 'Enter a valid name',
    taxIdInvalid: 'Invalid tax ID',
    cityNotServed: 'We do not deliver to this city.',
    unavailable: 'This shop has no WhatsApp number configured. Please contact the owner.',
  },

  contact: {
    title: 'Contact',
    phone: 'Phone',
    whatsapp: 'Chat on WhatsApp',
    whatsappGreeting: 'Hi, I would like more information',
    email: 'Email',
    address: 'Address',
    viewOnMap: '(View on map)',
    openingHours: 'Opening hours',
    status: 'Status',
    open: 'Open now',
    closed: 'Closed now',
    closedAllDay: 'Closed',
    noHours: 'Opening hours not published.',
    holiday: 'Public holiday ({name})',
    notProvided: 'Not provided',
    social: 'Social',
  },

  weekday: {
    1: 'Monday',
    2: 'Tuesday',
    3: 'Wednesday',
    4: 'Thursday',
    5: 'Friday',
    6: 'Saturday',
    7: 'Sunday',
  },

  privacy: {
    link: 'Privacy',
    title: 'Privacy',
    intro:
      'This shop was built to work without keeping personal data about its customers. This page describes exactly what happens to what you type.',
    browserTitle: 'What never leaves your browser',
    browserBody:
      'Your name, phone number, tax ID, postcode and address stay on this device and in the WhatsApp message you send. None of it is sent to or stored by the shop — the database has no column for any of it.',
    serverTitle: 'What the shop records',
    serverBody:
      'Items, quantities, amounts, fulfilment type and the delivery city, so the owner has a sales history. None of those records identify you.',
    analyticsTitle: 'Usage measurement',
    analyticsBody:
      'We count anonymous actions — offer viewed, added to cart, checkout started, WhatsApp opened — using a random key held only in this tab, which disappears when you close the browser. We set no tracking cookies and store no IP addresses.',
    cartTitle: 'Cart',
    cartBody: 'Your cart is kept in this browser for 24 hours and then discarded.',
    contactTitle: 'Questions',
    contactBody: 'Get in touch using the contact details on this site.',
  },

  auth: {
    title: 'Admin sign-in',
    username: 'Username',
    password: 'Password',
    signIn: 'Sign in',
    signingIn: 'Signing in...',
    failed: 'Incorrect username or password.',
  },

  admin: {
    title: 'Promotions admin',
    settingsTitle: 'Shop settings',
    settingsIntro:
      'Everything on this screen used to be code: name, colours, contact, currency, fees and hours. Changing it here changes the shop with no redeploy.',
    identity: 'Identity',
    location: 'Location',
    contact: 'Contact',
    commerce: 'Commerce',
    checkoutFields: 'Checkout',
    operation: 'Operation',
    storeName: 'Shop name',
    tagline: 'Tagline',
    logoUrl: 'Logo URL',
    primaryColor: 'Primary colour',
    secondaryColor: 'Secondary colour',
    address: 'Address',
    city: 'City',
    countryCode: 'Country (2 letters)',
    timeZone: 'Time zone',
    mapQuery: 'Map search',
    phone: 'Phone',
    whatsAppNumber: 'WhatsApp (digits only, with country code)',
    whatsAppManaged:
      'Set by Store__WhatsAppNumber in the environment; editing here has no effect while that variable is set.',
    email: 'Email',
    instagramUrl: 'Instagram',
    facebookUrl: 'Facebook',
    currency: 'Currency',
    locale: 'Language',
    deliveryEnabled: 'Offers delivery',
    pickupEnabled: 'Offers pick-up',
    deliveryFee: 'Delivery fee',
    minDeliveryTotal: 'Minimum for delivery',
    deliveryCities: 'Cities served (one per line)',
    collectTaxId: 'Ask for a tax ID at checkout',
    collectPostalCode: 'Ask for a postcode at checkout',
    openingHours: 'Opening hours',
    addRange: 'Add hours',
    businessNumber: 'Company number',
    technicalManagerName: 'Responsible pharmacist',
    technicalManagerLicense: 'Registration number',
    footerText: 'Footer text',
    saved: 'Settings saved.',
    saveFailed: 'Could not save the settings.',

    logout: 'Sign out',
    newPromotion: 'New offer',
    editPromotion: 'Edit offer #{id}',
    promotionName: 'Name',
    category: 'Category',
    price: 'Price',
    priceBefore: 'Price before',
    dateStart: 'Starts',
    dateEnd: 'Ends',
    image: 'Image',
    publish: 'Published',
    requiresPrescription: 'Prescription required',
    savePromotion: 'Save offer',
    formInvalid: 'Fill every field correctly. The price must be lower than the price before.',
    registered: 'Offers',

    // Broadcast. The message is assembled from these lines and opened in
    // WhatsApp with no recipient, so the shopkeeper picks who receives it.
    broadcastEndingSoon: 'Share {count} ending soon',
    broadcastHeading: 'Offers ending at {store}:',
    broadcastLine: '• {name} — {price} ({deadline})',
    broadcastLineDiscounted: 'was {was}, now {now}, −{percent}%',

    validity: 'Validity',
    status: 'Status',
    edit: 'Edit',
    duplicate: 'Duplicate',
    archive: 'Archive',
    noPromotions: 'No offers yet',
    noImage: 'no image',
    reactivatedFrom: 'reactivated from #{id}',
    missingImages:
      '{count} offer(s) point at an image that is no longer on disk. Reactivate them with a new image to fix it.',
    archivedTitle: 'Archived',
    refresh: 'Refresh',
    archivedIntro:
      'Finished offers keep their image. Reactivating creates a new offer with the same artwork and a new window, with no re-upload.',
    archivedAt: 'Archived on',
    reactivate: 'Reactivate',
    noArchived: 'Nothing archived',
    newDateStart: 'New start date',
    newDateEnd: 'New end date',
    windowRequired: 'Set the window before reactivating or duplicating.',
    categoriesTitle: 'Categories',
    categoriesIntro:
      'The seeded categories are pharmacy ones. A different kind of shop defines its own here, with no code change.',
    newCategory: 'New category',
    add: 'Add',
    rename: 'Rename',
    deleteCategory: 'Delete',
    confirmDeleteCategory: 'Delete the category "{name}"?',
    noCategories: 'No categories yet',
  },
} as const
