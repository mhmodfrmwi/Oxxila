// src/content/docsContent.ts
// Static, bilingual copy for the Docs page (About + guides + policies). Nothing here comes from the
// CMS/API, so the page renders instantly and works offline-first. Facts mirror how the store really
// works (Egypt only, EGP, card + cash on delivery, 14-day returns, tracked delivery, store credit).

export interface DocsTextItem {
  title: string
  description: string
}

export interface DocsAboutContent {
  intro: { eyebrow: string; title: string; paragraphs: string[]; cards: DocsTextItem[] }
  quality: { title: string; subtitle: string; cards: DocsTextItem[] }
  medical: { title: string; subtitle: string; cards: DocsTextItem[] }
  infrastructure: { title: string; cards: DocsTextItem[] }
  authenticity: { title: string; description: string; buttonLabel: string }
}

export interface DocsCardSection {
  title: string
  body: string
}

export interface DocsCard {
  /** Anchor id (kept stable: other pages link to /docs#privacy etc.). */
  id: string
  title: string
  subtitle: string
  sections: DocsCardSection[]
}

export interface DocsLocaleContent {
  about: DocsAboutContent
  cards: DocsCard[]
}

const en: DocsLocaleContent = {
  about: {
    intro: {
      eyebrow: 'A New Inception',
      title: 'About Oxxila',
      paragraphs: [
        'Oxxila Pharma is an Egyptian pharmaceutical skincare company built on rigorous science, regulatory compliance, and clinical integrity. We manufacture and distribute dermatologist-trusted solutions for consumers who expect medical-grade standards.',
        'From proprietary formulations to curated international imports, every product in our portfolio is selected and validated against pharmaceutical quality benchmarks — so your skincare routine is informed, safe, and effective.',
        'We believe good skincare starts with clear information. That is why every product page lists its ingredients and how to use it, and why our team is always one message away when you need guidance.',
      ],
      cards: [
        { title: 'Proprietary Formulations', description: 'In-house R&D and manufacturing aligned with EDA requirements and GMP protocols.' },
        { title: 'Curated Imports', description: 'Premium global brands vetted for authenticity, stability, and clinical relevance.' },
        { title: 'Expert Guidance', description: 'Recommendations shaped with dermatology experts and clinical advisors.' },
        { title: 'Clear Ingredients', description: 'Every product page lists its ingredients and how to use it.' },
      ],
    },
    quality: {
      title: 'Quality & Compliance',
      subtitle:
        'Every product in our portfolio meets pharmaceutical-grade standards enforced through regulatory oversight and certified manufacturing.',
      cards: [
        { title: 'EDA-Registered', description: 'All marketed products are registered with the Egyptian Drug Authority for safety and traceability.' },
        { title: 'GMP Standards', description: 'Manufacturing partners operate under Good Manufacturing Practice for consistent product quality.' },
        { title: 'ISO-Certified', description: 'Quality management systems certified to international ISO standards across our supply chain.' },
        { title: 'Batch Traceability', description: 'Products can be traced back by batch from shelf to source.' },
        { title: 'Authenticity Checks', description: 'Each product is verified for authenticity before it reaches you.' },
        { title: 'Safety Review', description: 'Safety and labelling are reviewed against regulatory requirements.' },
      ],
    },
    medical: {
      title: 'Medically Aligned Solutions',
      subtitle:
        'We collaborate with dermatology experts and clinical advisors to ensure every recommendation reflects evidence-based skincare science.',
      cards: [
        { title: 'R&D Focused', description: 'Continuous research into active ingredients, stability, and skin compatibility.' },
        { title: 'Medical Grade Protocols', description: 'Formulation and handling processes aligned with pharmaceutical best practices.' },
        { title: 'Regulated Content', description: 'Product information reviewed for clinical accuracy and regulatory compliance.' },
        { title: 'Skin-Type Guidance', description: 'Clear guidance on which products suit oily, dry, combination, or sensitive skin.' },
        { title: 'Safety First', description: 'Usage notes and precautions are shown so you can choose with confidence.' },
        { title: 'Ask a Professional', description: 'For skin conditions or allergies, we recommend consulting a dermatologist first.' },
      ],
    },
    infrastructure: {
      title: 'Infrastructure & Supply Chain',
      cards: [
        { title: 'Licensed Infrastructure', description: 'EDA-licensed facilities for storage, handling, and distribution.' },
        { title: 'Certified Warehouse', description: 'Climate-controlled warehousing with batch traceability.' },
        { title: 'Monitored Supply Chain', description: 'End-to-end logistics monitoring from manufacturer to your door.' },
        { title: 'Careful Packaging', description: 'Orders are packed to protect products in transit.' },
        { title: 'Tracked Delivery', description: 'Follow every order from preparation to your door.' },
        { title: 'Responsive Support', description: 'Our team helps with delivery, returns, and product questions.' },
      ],
    },
    authenticity: {
      title: 'Authenticity Seal',
      description:
        'Our entire portfolio is EDA-registered. Every product you receive is verified for authenticity, safety, and regulatory compliance.',
      buttonLabel: 'View Certificate',
    },
  },
  cards: [
    {
      id: 'ordering',
      title: 'How Ordering Works',
      subtitle: 'From browsing to your door in five simple steps.',
      sections: [
        { title: 'Browse and choose', body: 'Explore the Shop, filter by skin concern, category, or brand, and open any product to see its ingredients, benefits, and how to use it.' },
        { title: 'Add to your cart', body: 'You can add products and save favourites without an account. Your cart is kept on your device and merged into your account when you sign in.' },
        { title: 'Check out', body: 'Sign in or create an account, choose or add a delivery address with a contact phone number, and apply a coupon code if you have one.' },
        { title: 'Pay your way', body: 'Pay securely by card, or choose cash on delivery where available. Any gift balance (store credit) is applied automatically at checkout.' },
        { title: 'Confirm and track', body: 'You receive a confirmation email with your order number. Follow every status update from your account on the Track Order page.' },
      ],
    },
    {
      id: 'payments',
      title: 'Payments & Pricing',
      subtitle: 'Clear prices, secure payment, and flexible options.',
      sections: [
        { title: 'Prices in Egyptian pounds', body: 'All prices are shown in EGP. The total you see at checkout — including any discount and shipping — is what you pay.' },
        { title: 'Card payments', body: 'Cards are processed by our payment provider on its secure payment page. Oxxila never stores your full card number or security code.' },
        { title: 'Cash on delivery', body: 'Where available you can pay the courier in cash when your order arrives. Please keep the exact amount ready if possible.' },
        { title: 'Coupons and offers', body: 'Enter a coupon code in your cart to see your saving before you pay. One code can be applied per order, and it counts as used only once your order is placed.' },
        { title: 'Store credit (gift balance)', body: 'Refunds on cash-on-delivery returns and gift cards are added to your store credit. It is applied automatically to your next purchases.' },
      ],
    },
    {
      id: 'shipping-policy',
      title: 'Shipping Policy',
      subtitle: 'Delivery coverage, timelines, and shipping methods across Egypt.',
      sections: [
        { title: 'Coverage', body: 'We deliver across Egypt through our active shipping partners. Availability of same-day or next-day options depends on your city and the carrier at checkout. We do not currently ship outside Egypt.' },
        { title: 'Processing time', body: 'Orders are typically prepared within 1–2 business days after payment confirmation (or after a cash-on-delivery order is placed). You receive tracking details once the shipment is handed to the carrier.' },
        { title: 'Estimated delivery', body: 'Standard delivery usually takes 2–5 business days depending on location. Remote areas may need more time. Dates shown at checkout are estimates.' },
        { title: 'Shipping fees', body: 'Fees are calculated at checkout from your destination, order value, and shipping method. Promotional free-shipping offers (for example above a minimum order value) apply when announced.' },
        { title: 'Tracking your order', body: 'Follow your order from the Track Order page in your account. The status moves from received and preparing, to handed to the carrier, in transit, and delivered.' },
        { title: 'Delivery contact and address', body: 'Each address has its own contact phone number, so the courier can reach the right person. Please make sure the phone and address are accurate and that someone can receive the parcel.' },
        { title: 'Failed delivery', body: 'If delivery fails because details are incorrect or the recipient cannot be reached, a re-delivery fee may apply.' },
        { title: 'Inspect on arrival', body: 'Check the package when it arrives. If it looks damaged or tampered with, tell the courier and contact us within 48 hours so we can resolve it.' },
      ],
    },
    {
      id: 'refund-policy',
      title: 'Refund & Returns Policy',
      subtitle: 'Returns, exchanges, and refund timelines for Oxxila orders.',
      sections: [
        { title: 'Return window', body: 'You may request a return within 14 days of delivery, provided products are unused, in their original sealed packaging, and accompanied by proof of purchase.' },
        { title: 'Non-returnable items', body: 'For hygiene and safety, opened or used skincare products, personal-care items that cannot be resold, and gift cards are not eligible for return — unless the item is defective, damaged, or was sent by mistake.' },
        { title: 'How to start a return', body: 'Open your order in your account and choose Return, or contact support with your order number. Once approved, follow the pickup or drop-off instructions we send you.' },
        { title: 'Refund method and timing', body: 'Card payments are refunded to the original payment method after we receive and inspect the return. Cash-on-delivery orders are refunded as store credit (gift balance) for use on future purchases.' },
        { title: 'Damaged, expired, or wrong items', body: 'Contact us within 48 hours of delivery with photos. We will arrange a replacement or refund at no extra cost to you.' },
        { title: 'Cancelling an order', body: 'You can cancel an order from its tracking page until it is handed to the carrier. Paid orders cancelled before shipping are refunded and the items return to stock.' },
        { title: 'Shipping costs on returns', body: 'Return shipping is free when the item was damaged, defective, or sent in error. For other eligible returns, the original shipping fee is non-refundable.' },
        { title: 'Exchanges', body: 'If an item arrives damaged, expired, or wrong, we replace it at no cost, delivery included. If you ordered the wrong item, you can ask to exchange it while it is unused and sealed — we confirm this with photos first, and delivery costs for that exchange may apply.' },
        { title: 'Photos help us decide faster', body: 'When you start a return or report a problem, attach clear photos of the item, its sealed packaging, and the delivery label. This lets us verify and approve your request quickly.' },
        { title: 'Skin-type suitability', body: 'Skin reacts differently from person to person, so an opened product that simply does not suit your skin cannot be returned. If you are unsure, ask us or a dermatologist before opening a product.' },
      ],
    },
    {
      id: 'privacy',
      title: 'Privacy Policy',
      subtitle: 'How Oxxila collects, uses, and protects your information.',
      sections: [
        { title: 'Information we collect', body: 'Account details (name, email, phone), delivery addresses, order history, and technical data such as device and browser information when you use the storefront.' },
        { title: 'How we use your data', body: 'To process orders, deliver products, provide support, send order updates, improve our services, and meet legal obligations.' },
        { title: 'Cookies and local storage', body: 'We use cookies and your browser storage to keep you signed in, keep your cart and favourites as a guest, and remember preferences such as language and theme. You can control cookies in your browser settings.' },
        { title: 'Sharing with third parties', body: 'We share data only with trusted providers needed to run the business — payment processors, shipping carriers, and hosting and email services — under appropriate safeguards. We do not sell your personal data.' },
        { title: 'Payments', body: 'Card details are entered on our payment provider’s secure page. Oxxila does not store your full card number or security code.' },
        { title: 'Security', body: 'We use encrypted connections and access controls to protect your data. No system is completely secure, so please keep your password private.' },
        { title: 'Retention and your rights', body: 'We keep personal data as long as needed for orders, legal requirements, and legitimate business purposes. You can ask to access, correct, or delete your account data by contacting us.' },
        { title: 'Children', body: 'The storefront is intended for adults. We do not knowingly collect personal data from children under 18.' },
      ],
    },
    {
      id: 'terms',
      title: 'Terms & Conditions',
      subtitle: 'Rules for using the Oxxila storefront and placing orders.',
      sections: [
        { title: 'Agreement', body: 'By using Oxxila and placing orders you agree to these terms and to our Shipping, Refund, and Privacy policies.' },
        { title: 'Your account', body: 'You are responsible for keeping your login details secure and for activity under your account. Provide accurate information and tell us promptly if you suspect unauthorised access.' },
        { title: 'Product information', body: 'We aim to describe products and ingredients accurately. Product information is educational and is not medical advice — consult a dermatologist or pharmacist before use if you have a skin condition or allergy, or are pregnant or nursing.' },
        { title: 'Pricing and availability', body: 'Prices are in Egyptian pounds and may change without notice. Items are subject to availability. If a pricing or stock error occurs we may cancel the order and refund any payment in full.' },
        { title: 'Orders', body: 'An order is confirmed once you receive a confirmation email. We may limit quantities or decline orders that appear fraudulent or abusive.' },
        { title: 'Acceptable use', body: 'Do not use the storefront unlawfully, disrupt or attempt to access our systems without permission, scrape data automatically, or post false or abusive reviews.' },
        { title: 'Intellectual property', body: 'All text, images, logos, and branding belong to Oxxila or its licensors and may not be reused without written permission.' },
        { title: 'Liability', body: 'To the extent the law allows, Oxxila is not liable for indirect or consequential losses from using the storefront. Your statutory consumer rights are not affected.' },
        { title: 'Changes and governing law', body: 'We may update these terms; the latest version is always on this page. They are governed by the laws of the Arab Republic of Egypt.' },
      ],
    },
    {
      id: 'faq',
      title: 'Frequently Asked Questions',
      subtitle: 'Quick answers to what customers ask most.',
      sections: [
        { title: 'Are Oxxila products authentic?', body: 'Yes. Our portfolio is EDA-registered and every product is verified for authenticity before it ships.' },
        { title: 'Do I need an account to shop?', body: 'You can browse, add to cart, and save favourites as a guest. You sign in or register at checkout so we can deliver and track your order.' },
        { title: 'How do I track my order?', body: 'Open Track Order from your account. You also receive a confirmation email with your order number.' },
        { title: 'Can I change my delivery address after ordering?', body: 'Contact support as soon as possible with your order number. We can usually help while the order is still being prepared, before it is handed to the carrier.' },
        { title: 'Can I use more than one coupon?', body: 'One coupon code can be applied per order. Your saving is shown in your cart before you pay.' },
        { title: 'What if I am not available to receive my parcel?', body: 'The courier will contact the phone number on your address. If delivery fails, a re-delivery fee may apply — please keep your phone reachable.' },
        { title: 'Can I return a product I have already opened?', body: 'For hygiene and safety, opened or used products cannot be returned unless they are defective, damaged, or were sent by mistake.' },
        { title: 'Which skin type is a product for?', body: 'Each product page lists its ingredients, benefits, and how to use it. For skin conditions or allergies, we recommend asking a dermatologist first.' },
      ],
    },
  ],
}

const ar: DocsLocaleContent = {
  about: {
    intro: {
      eyebrow: 'بداية جديدة',
      title: 'عن أوكسيلا',
      paragraphs: [
        'أوكسيلا فارما شركة مصرية للعناية الصيدلانية بالبشرة، قائمة على العلم الدقيق والالتزام باللوائح والنزاهة السريرية. نُصنّع ونوزّع حلولًا يثق بها أطباء الجلدية للعملاء الذين يتوقعون معايير بمستوى طبي.',
        'من التركيبات الحصرية إلى الواردات العالمية المختارة، يخضع كل منتج في تشكيلتنا للاختيار والتحقق وفق معايير الجودة الصيدلانية، ليكون روتين العناية ببشرتك مدروسًا وآمنًا وفعّالًا.',
        'نؤمن بأن العناية الجيدة بالبشرة تبدأ بمعلومة واضحة. لذلك تعرض كل صفحة منتج مكوناته وطريقة استخدامه، ويبقى فريقنا قريبًا منك كلما احتجت إلى إرشاد.',
      ],
      cards: [
        { title: 'تركيبات حصرية', description: 'بحث وتطوير وتصنيع داخلي متوافق مع متطلبات هيئة الدواء المصرية وبروتوكولات GMP.' },
        { title: 'واردات مختارة', description: 'علامات عالمية مميزة يتم فحصها للتأكد من أصالتها وثباتها وملاءمتها السريرية.' },
        { title: 'إرشاد المتخصصين', description: 'توصيات تُبنى بالتعاون مع خبراء الجلدية والمستشارين السريريين.' },
        { title: 'مكونات واضحة', description: 'كل صفحة منتج تعرض مكوناته وطريقة استخدامه.' },
      ],
    },
    quality: {
      title: 'الجودة والامتثال',
      subtitle: 'كل منتج في تشكيلتنا يستوفي معايير صيدلانية تُطبَّق عبر الرقابة التنظيمية والتصنيع المعتمد.',
      cards: [
        { title: 'مسجّل لدى هيئة الدواء المصرية', description: 'جميع المنتجات المطروحة مسجّلة لدى هيئة الدواء المصرية لضمان السلامة وإمكانية التتبع.' },
        { title: 'معايير GMP', description: 'يعمل شركاء التصنيع وفق ممارسات التصنيع الجيد لضمان جودة ثابتة للمنتج.' },
        { title: 'حاصل على شهادات ISO', description: 'نظم إدارة الجودة معتمدة وفق معايير ISO الدولية على امتداد سلسلة الإمداد لدينا.' },
        { title: 'تتبّع التشغيلات', description: 'يمكن تتبع المنتجات بحسب التشغيلة من الرف حتى المصدر.' },
        { title: 'فحص الأصالة', description: 'يتم التحقق من أصالة كل منتج قبل أن يصل إليك.' },
        { title: 'مراجعة السلامة', description: 'تُراجَع السلامة وبيانات العبوة وفق المتطلبات التنظيمية.' },
      ],
    },
    medical: {
      title: 'حلول متوافقة طبيًا',
      subtitle: 'نتعاون مع خبراء الجلدية والمستشارين السريريين لنضمن أن كل توصية تعكس علم العناية بالبشرة المبني على الأدلة.',
      cards: [
        { title: 'يرتكز على البحث والتطوير', description: 'بحث مستمر في المكونات الفعّالة والثبات وملاءمتها للبشرة.' },
        { title: 'بروتوكولات بمستوى طبي', description: 'عمليات التركيب والتداول متوافقة مع أفضل الممارسات الصيدلانية.' },
        { title: 'محتوى خاضع للمراجعة', description: 'معلومات المنتجات تُراجَع للتأكد من دقتها السريرية والتزامها باللوائح.' },
        { title: 'إرشاد حسب نوع البشرة', description: 'إرشاد واضح لما يناسب البشرة الدهنية أو الجافة أو المختلطة أو الحساسة.' },
        { title: 'السلامة أولًا', description: 'تُعرض ملاحظات الاستخدام والاحتياطات لتختار بثقة.' },
        { title: 'استشر مختصًا', description: 'عند وجود حالة جلدية أو حساسية، ننصح باستشارة طبيب جلدية أولًا.' },
      ],
    },
    infrastructure: {
      title: 'البنية التحتية وسلسلة الإمداد',
      cards: [
        { title: 'بنية تحتية مرخّصة', description: 'منشآت مرخّصة من هيئة الدواء المصرية للتخزين والتداول والتوزيع.' },
        { title: 'مخزن معتمد', description: 'تخزين بتحكم في درجات الحرارة مع إمكانية تتبع التشغيلات.' },
        { title: 'سلسلة إمداد مراقَبة', description: 'متابعة لوجستية متكاملة من المصنّع حتى باب منزلك.' },
        { title: 'تغليف محكم', description: 'يُجهَّز الطلب بتغليف يحمي المنتجات أثناء النقل.' },
        { title: 'توصيل متتبَّع', description: 'تابع كل طلب من التجهيز حتى باب منزلك.' },
        { title: 'دعم سريع الاستجابة', description: 'يساعدك فريقنا في التوصيل والإرجاع وأسئلة المنتجات.' },
      ],
    },
    authenticity: {
      title: 'ختم الأصالة',
      description: 'تشكيلتنا كاملة مسجّلة لدى هيئة الدواء المصرية. كل منتج يصلك يتم التحقق من أصالته وسلامته والتزامه باللوائح.',
      buttonLabel: 'عرض الشهادة',
    },
  },
  cards: [
    {
      id: 'ordering',
      title: 'كيف يتم الطلب',
      subtitle: 'من التصفح إلى باب بيتك في خمس خطوات بسيطة.',
      sections: [
        { title: 'تصفّح واختر', body: 'استكشف المتجر وفلتر حسب مشكلة البشرة أو الفئة أو العلامة، وافتح أي منتج لترى مكوناته وفوائده وطريقة استخدامه.' },
        { title: 'أضف إلى السلة', body: 'يمكنك إضافة المنتجات وحفظ المفضلة بدون حساب. تُحفظ سلتك على جهازك وتنضم إلى حسابك عند تسجيل الدخول.' },
        { title: 'أتمم الطلب', body: 'سجّل الدخول أو أنشئ حسابًا، واختر عنوان التوصيل أو أضف عنوانًا جديدًا مع رقم هاتف للتواصل، وطبّق كود الخصم إن وجد.' },
        { title: 'ادفع بالطريقة المناسبة', body: 'ادفع بأمان بالبطاقة، أو اختر الدفع عند الاستلام عند توفره. ويُطبَّق أي رصيد هدية (رصيد المتجر) تلقائيًا عند إتمام الطلب.' },
        { title: 'تأكيد وتتبّع', body: 'تصلك رسالة تأكيد على بريدك برقم الطلب. وتتابع كل تحديث للحالة من حسابك في صفحة تتبع الطلب.' },
      ],
    },
    {
      id: 'payments',
      title: 'الدفع والأسعار',
      subtitle: 'أسعار واضحة ودفع آمن وخيارات مرنة.',
      sections: [
        { title: 'الأسعار بالجنيه المصري', body: 'جميع الأسعار معروضة بالجنيه المصري. الإجمالي الذي تراه عند إتمام الطلب — شاملًا أي خصم والشحن — هو ما تدفعه.' },
        { title: 'الدفع بالبطاقة', body: 'تتم معالجة البطاقات عبر مزوّد الدفع في صفحته الآمنة. لا تحتفظ أوكسيلا برقم بطاقتك كاملًا ولا برمز الأمان.' },
        { title: 'الدفع عند الاستلام', body: 'عند توفره يمكنك الدفع نقدًا للمندوب عند وصول طلبك. يفضل تجهيز المبلغ المطلوب.' },
        { title: 'الكوبونات والعروض', body: 'أدخل كود الخصم في السلة لترى مقدار التوفير قبل الدفع. يمكن تطبيق كود واحد لكل طلب، ويُحتسب كمستخدم بعد إتمام الطلب فقط.' },
        { title: 'رصيد المتجر (رصيد الهدية)', body: 'تُضاف إلى رصيدك مبالغ استرداد مرتجعات الدفع عند الاستلام وبطاقات الهدايا، ويُطبَّق تلقائيًا على مشترياتك القادمة.' },
      ],
    },
    {
      id: 'shipping-policy',
      title: 'سياسة الشحن',
      subtitle: 'مناطق التوصيل ومدده وطرق الشحن داخل مصر.',
      sections: [
        { title: 'مناطق التغطية', body: 'نوصّل إلى جميع أنحاء مصر عبر شركاء الشحن لدينا. يعتمد توفر التوصيل في نفس اليوم أو اليوم التالي على مدينتك وشركة الشحن عند إتمام الطلب. لا نشحن حاليًا خارج مصر.' },
        { title: 'مدة التجهيز', body: 'يتم تجهيز الطلبات عادةً خلال 1–2 يوم عمل بعد تأكيد الدفع (أو بعد تقديم طلب الدفع عند الاستلام). تصلك بيانات التتبع بمجرد تسليم الشحنة لشركة الشحن.' },
        { title: 'موعد التوصيل المتوقع', body: 'يستغرق التوصيل العادي عادةً من 2 إلى 5 أيام عمل حسب الموقع، وقد تحتاج المناطق البعيدة وقتًا أطول. التواريخ المعروضة عند إتمام الطلب تقديرية.' },
        { title: 'رسوم الشحن', body: 'تُحتسب الرسوم عند إتمام الطلب بحسب الوجهة وقيمة الطلب وطريقة الشحن. وتُطبَّق عروض الشحن المجاني الترويجية (مثل حد أدنى لقيمة الطلب) عند الإعلان عنها.' },
        { title: 'تتبع طلبك', body: 'تابع طلبك من صفحة تتبع الطلب في حسابك. تنتقل الحالة من تم الاستلام والتجهيز، إلى التسليم لشركة الشحن، ثم في الطريق، ثم تم التوصيل.' },
        { title: 'هاتف وعنوان التوصيل', body: 'لكل عنوان رقم هاتف خاص به ليتمكن المندوب من الوصول للشخص الصحيح. تأكد من صحة الهاتف والعنوان ومن وجود من يستلم الشحنة.' },
        { title: 'فشل التوصيل', body: 'إذا فشل التوصيل بسبب بيانات غير صحيحة أو تعذّر الوصول للمستلم، فقد تُطبَّق رسوم إعادة التوصيل.' },
        { title: 'افحص الشحنة عند الوصول', body: 'افحص الشحنة عند وصولها. إذا بدت تالفة أو مفتوحة، أخبر المندوب وتواصل معنا خلال 48 ساعة لنحل الأمر.' },
      ],
    },
    {
      id: 'refund-policy',
      title: 'سياسة الاسترداد والإرجاع',
      subtitle: 'الإرجاع والاستبدال ومدد الاسترداد لطلبات أوكسيلا.',
      sections: [
        { title: 'مدة الإرجاع', body: 'يمكنك طلب الإرجاع خلال 14 يومًا من الاستلام، بشرط أن تكون المنتجات غير مستخدمة وبعبوتها الأصلية المغلقة ومعها ما يثبت الشراء.' },
        { title: 'منتجات غير قابلة للإرجاع', body: 'لأسباب صحية وللسلامة، لا تُرجَع منتجات العناية المفتوحة أو المستخدمة ومنتجات العناية الشخصية التي لا يمكن إعادة بيعها وبطاقات الهدايا — إلا إذا كان المنتج معيبًا أو تالفًا أو أُرسل بالخطأ.' },
        { title: 'كيف تبدأ طلب الإرجاع', body: 'افتح طلبك في حسابك واختر إرجاع، أو تواصل مع الدعم برقم طلبك. بعد الموافقة، اتّبع تعليمات الاستلام أو التسليم المرسلة إليك.' },
        { title: 'طريقة الاسترداد ومدته', body: 'تُرد مدفوعات البطاقات إلى وسيلة الدفع الأصلية بعد استلام المرتجع وفحصه. أما طلبات الدفع عند الاستلام فتُرد كرصيد في المتجر (رصيد هدية) لاستخدامه في مشترياتك القادمة.' },
        { title: 'منتجات تالفة أو منتهية أو خاطئة', body: 'تواصل معنا خلال 48 ساعة من الاستلام مرفقًا بصور. سنرتّب استبدالًا أو استردادًا دون أي تكلفة إضافية عليك.' },
        { title: 'إلغاء الطلب', body: 'يمكنك إلغاء الطلب من صفحة تتبعه قبل تسليمه لشركة الشحن. يُرد مبلغ الطلبات المدفوعة التي أُلغيت قبل الشحن، وتعود المنتجات إلى المخزون.' },
        { title: 'تكلفة الشحن في المرتجعات', body: 'الشحن مجاني عند الإرجاع إذا كان المنتج تالفًا أو معيبًا أو أُرسل بالخطأ. وفي حالات الإرجاع الأخرى المؤهلة، لا تُرد رسوم الشحن الأصلية.' },
        { title: 'الاستبدال', body: 'إذا وصل المنتج تالفًا أو منتهي الصلاحية أو خاطئًا، نستبدله دون أي تكلفة شاملة التوصيل. وإذا طلبت منتجًا بالخطأ، يمكنك طلب استبداله ما دام غير مستخدم ومغلقًا — نتأكد من ذلك بالصور أولًا، وقد تُطبَّق تكلفة توصيل لهذا الاستبدال.' },
        { title: 'الصور تسرّع القرار', body: 'عند بدء الإرجاع أو الإبلاغ عن مشكلة، أرفق صورًا واضحة للمنتج وعبوته المغلقة وبيانات التوصيل. هذا يمكّننا من التحقق والموافقة على طلبك بسرعة.' },
        { title: 'ملاءمة نوع البشرة', body: 'تختلف استجابة البشرة من شخص لآخر، لذا لا يمكن إرجاع منتج مفتوح لمجرد أنه لم يناسب بشرتك. وإذا لم تكن متأكدًا، اسألنا أو استشر طبيب جلدية قبل فتح المنتج.' },
      ],
    },
    {
      id: 'privacy',
      title: 'سياسة الخصوصية',
      subtitle: 'كيف تجمع أوكسيلا معلوماتك وتستخدمها وتحميها.',
      sections: [
        { title: 'المعلومات التي نجمعها', body: 'بيانات الحساب (الاسم والبريد والهاتف) وعناوين التوصيل وسجل الطلبات والبيانات التقنية مثل معلومات الجهاز والمتصفح عند استخدامك المتجر.' },
        { title: 'كيف نستخدم بياناتك', body: 'لمعالجة الطلبات وتوصيل المنتجات وتقديم الدعم وإرسال تحديثات الطلب وتحسين خدماتنا والالتزام بالمتطلبات القانونية.' },
        { title: 'ملفات الارتباط والتخزين المحلي', body: 'نستخدم ملفات الارتباط وتخزين المتصفح لإبقائك مسجّل الدخول وحفظ سلتك ومفضلتك كزائر وتذكّر تفضيلاتك مثل اللغة والمظهر. يمكنك التحكم في ملفات الارتباط من إعدادات المتصفح.' },
        { title: 'المشاركة مع أطراف أخرى', body: 'نشارك البيانات فقط مع جهات موثوقة لازمة لتشغيل النشاط — مثل معالجي الدفع وشركات الشحن وخدمات الاستضافة والبريد — وفق ضمانات مناسبة. ولا نبيع بياناتك الشخصية.' },
        { title: 'المدفوعات', body: 'تُدخل بيانات البطاقة في صفحة مزوّد الدفع الآمنة. لا تحتفظ أوكسيلا برقم بطاقتك كاملًا ولا برمز الأمان.' },
        { title: 'الأمان', body: 'نستخدم اتصالات مشفّرة وضوابط وصول لحماية بياناتك. لا يوجد نظام آمن بالكامل، لذا يرجى الحفاظ على سرية كلمة المرور.' },
        { title: 'الاحتفاظ بالبيانات وحقوقك', body: 'نحتفظ بالبيانات الشخصية للمدة اللازمة للطلبات والمتطلبات القانونية والأغراض التجارية المشروعة. يمكنك طلب الاطلاع على بيانات حسابك أو تصحيحها أو حذفها بالتواصل معنا.' },
        { title: 'الأطفال', body: 'المتجر موجّه للبالغين. لا نجمع عن علم بيانات شخصية من أطفال دون 18 عامًا.' },
      ],
    },
    {
      id: 'terms',
      title: 'الشروط والأحكام',
      subtitle: 'قواعد استخدام متجر أوكسيلا وتقديم الطلبات.',
      sections: [
        { title: 'الموافقة', body: 'باستخدامك أوكسيلا وتقديمك للطلبات، فإنك توافق على هذه الشروط وعلى سياسات الشحن والاسترداد والخصوصية لدينا.' },
        { title: 'حسابك', body: 'أنت مسؤول عن الحفاظ على سرية بيانات دخولك وعن النشاط عبر حسابك. قدّم معلومات صحيحة وأبلغنا فورًا إذا اشتبهت في دخول غير مصرّح به.' },
        { title: 'معلومات المنتجات', body: 'نسعى لوصف المنتجات والمكونات بدقة. معلومات المنتجات للتوعية وليست نصيحة طبية — استشر طبيب جلدية أو صيدلي قبل الاستخدام إذا كنت تعاني من حالة جلدية أو حساسية أو كنتِ حاملًا أو مرضعة.' },
        { title: 'الأسعار والتوافر', body: 'الأسعار بالجنيه المصري وقد تتغير دون إشعار. المنتجات خاضعة للتوافر. عند حدوث خطأ في السعر أو المخزون قد نلغي الطلب ونرد أي مبلغ مدفوع بالكامل.' },
        { title: 'الطلبات', body: 'يتأكد الطلب عند وصول رسالة التأكيد. يجوز لنا تحديد الكميات أو رفض الطلبات التي تبدو احتيالية أو مسيئة.' },
        { title: 'الاستخدام المقبول', body: 'لا تستخدم المتجر بصورة غير قانونية، ولا تعطّل أنظمتنا أو تحاول الدخول إليها دون تصريح، ولا تجمع البيانات آليًا، ولا تنشر تقييمات كاذبة أو مسيئة.' },
        { title: 'الملكية الفكرية', body: 'جميع النصوص والصور والشعارات والهوية مملوكة لأوكسيلا أو لمرخّصيها ولا يجوز إعادة استخدامها دون إذن كتابي.' },
        { title: 'المسؤولية', body: 'بالقدر الذي يسمح به القانون، لا تتحمل أوكسيلا مسؤولية الخسائر غير المباشرة أو التبعية الناتجة عن استخدام المتجر. ولا تتأثر حقوقك القانونية كمستهلك.' },
        { title: 'التعديلات والقانون الحاكم', body: 'قد نحدّث هذه الشروط، وتتوفر أحدث نسخة دائمًا في هذه الصفحة. وتخضع لقوانين جمهورية مصر العربية.' },
      ],
    },
    {
      id: 'faq',
      title: 'الأسئلة الشائعة',
      subtitle: 'إجابات سريعة عن أكثر ما يسأل عنه عملاؤنا.',
      sections: [
        { title: 'هل منتجات أوكسيلا أصلية؟', body: 'نعم. تشكيلتنا مسجّلة لدى هيئة الدواء المصرية ويتم التحقق من أصالة كل منتج قبل شحنه.' },
        { title: 'هل أحتاج حسابًا للشراء؟', body: 'يمكنك التصفح والإضافة للسلة وحفظ المفضلة كزائر. تسجّل الدخول أو تنشئ حسابًا عند إتمام الطلب لنتمكن من توصيل طلبك وتتبعه.' },
        { title: 'كيف أتتبع طلبي؟', body: 'افتح صفحة تتبع الطلب من حسابك. وتصلك أيضًا رسالة تأكيد على بريدك برقم الطلب.' },
        { title: 'هل يمكنني تغيير عنوان التوصيل بعد الطلب؟', body: 'تواصل مع الدعم في أقرب وقت برقم طلبك. غالبًا يمكننا المساعدة طالما الطلب قيد التجهيز قبل تسليمه لشركة الشحن.' },
        { title: 'هل يمكنني استخدام أكثر من كوبون؟', body: 'يمكن تطبيق كود خصم واحد لكل طلب، ويظهر مقدار التوفير في سلتك قبل الدفع.' },
        { title: 'ماذا لو لم أكن متاحًا لاستلام الشحنة؟', body: 'سيتصل المندوب برقم الهاتف المسجّل في عنوانك. إذا فشل التوصيل فقد تُطبَّق رسوم إعادة التوصيل، فيرجى إبقاء هاتفك متاحًا.' },
        { title: 'هل يمكنني إرجاع منتج فتحته؟', body: 'لأسباب صحية وللسلامة لا تُرجَع المنتجات المفتوحة أو المستخدمة إلا إذا كانت معيبة أو تالفة أو أُرسلت بالخطأ.' },
        { title: 'لأي نوع بشرة هذا المنتج؟', body: 'تعرض كل صفحة منتج مكوناته وفوائده وطريقة استخدامه. وعند وجود حالة جلدية أو حساسية ننصح باستشارة طبيب جلدية أولًا.' },
      ],
    },
  ],
}

export const DOCS_CONTENT = { en, ar } as const
export type DocsLanguage = keyof typeof DOCS_CONTENT
