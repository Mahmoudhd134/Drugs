import type en from "../en/access.ts";

const access: typeof en = {
    access: {
        noPermissionTitle: "لا توجد صلاحية",
        noPermissionDescription: "ليست لديك صلاحية لفتح هذه الصفحة. اطلبها من مالك العيادة إن احتجت إليها.",
        noPermissionTooltip: "ليست لديك صلاحية",
        goHome: "الذهاب إلى صفحة البداية",
        nothingToPick: "ليست لديك صلاحية للبحث في الأدوية أو البروتوكولات.",
        /** What each sold feature says of itself (`FeatureDeclaration` of the API) */
        soldFeatures: {
            staffAndPermissions: {
                is: "العيادة تضيف موظفيها ووظائفها بنفسها",
                without: "توقف وتستبدل بنفسك، ونضيف الموظف الزائد بطلب",
                stops: "تتوقف إضافة موظف وتغيير وظيفته وإنشاء وظيفة وتعديل صلاحياتها",
                stays: "يبقى كل موظف بوظيفته وصلاحياته، وإيقاف الموظف واستبداله",
                closing: "الموظفون النشطون: {{staff, count}}. الوظائف: {{jobs, count}}. تبقى كما هي، ولا يضيف أحد في العيادة موظفًا أو وظيفة.",
            },
        },
    },
    permissionModules: {
        catalog: "الأدوية والبروتوكولات",
        prescription: "الروشتة",
        patients: "المرضى والملفات",
        visits: "الزيارة",
        booking: "الحجز والدور",
        clinic: "العيادة",
        staff: "الموظفون والصلاحيات",
    },
    permissionResources: {
        drugs: "الأدوية",
        protocols: "البروتوكولات",
        prescriptions: "الروشتة",
        patients: "المرضى",
        visits: "الزيارات",
        files: "الملفات",
        bookings: "الحجوزات",
        clinic: "العيادة",
        staff: "الموظفون",
    },
    permissions: {
        drugs: {
            list: "عرض قائمة الأدوية والبحث فيها",
            details: "فتح دواء",
            create: "إضافة أدوية",
            update: "تعديل الأدوية",
            delete: "حذف الأدوية",
        },
        protocols: {
            list: "عرض قائمة البروتوكولات والبحث فيها",
            details: "فتح بروتوكول",
            create: "إضافة بروتوكولات",
            update: "تعديل البروتوكولات",
            delete: "حذف البروتوكولات",
        },
        prescriptions: {
            create: "كتابة الروشتات",
            reprint: "يرى الروشتة ويعيد طباعتها",
            otherPapers: "يكتب طلب التحاليل والتقارير والإجازات والتحويلات",
        },
        patients: {
            list: "يرى قائمة المرضى وبياناتهم الأساسية",
            edit: "يضيف مريضًا ويعدّل بياناته",
            merge: "يدمج ملفين",
            import: "يستورد مرضى من ملف",
            consent: "يسجل الموافقة وطلبات المريض",
        },
        visits: {
            prepare: "يجهز المريض قبل الدكتور",
            read: "يقرأ الزيارة والتشخيص",
            write: "يكتب الزيارة",
            allDoctors: "يشمل ذلك زيارات كل الأطباء (بدونها: زياراته فقط)",
            correct: "يصحح زيارة منتهية وينقلها لملف آخر",
            addDiagnoses: "يضيف تشخيصات العيادة",
            approveForms: "يعتمد محتوى نموذج",
            chooseForm: "يختار نموذج نوع كشف من النماذج المنشورة",
        },
        files: {
            upload: "يرفع ملفًا أو نتيجة",
            read: "يرى ملفات المريض ونتائجه",
        },
        bookings: {
            dayList: "يرى قائمة اليوم",
            edit: "يحجز ويؤجل ويلغي",
            queue: "يسجل الوصول ويحرك الدور",
            order: "يغيّر الترتيب ويُدخل المستعجل",
            doctorDelay: "يسجل تأخر الدكتور أو اعتذاره",
            enterMissed: "يُدخل ما فات بعد انقطاع",
            pastFollowUp: "يتجاوز مدة الإعادة بسبب",
            doctorsHours: "يحدد أوقات عمل الأطباء وإجازاتهم",
        },
        clinic: {
            servicePrices: "يعدّل سعر خدمة موجودة ومدتها ومدة الإعادة، ويوقفها",
            details: "يختار طرق العمل ويعدّل بيانات العيادة",
            staffAccess: "يوقف دخول موظف أو يستبدله أو يغيّر رقمه",
            accessHistory: "يرى سجل الاطلاع",
            downloadData: "ينزّل بيانات العيادة",
            dayNumbers: "يرى أعداد اليوم",
            sendRequests: "يرسل طلبًا للمنصة",
        },
        staff: {
            add: "يضيف موظفًا",
            changeJob: "يغيّر وظيفة موظف",
            editJobs: "ينشئ وظيفة ويعدّل صلاحياتها",
        },
    },
    permissionWords: {
        managesDrugs: "يدير أدوية العيادة وعلامتي «يُكتب في الدفتر الرسمي» و«له حد صرف»",
        managesProtocols: "يدير البروتوكولات",
        writesPrescriptions: "يكتب الروشتة ويطبعها",
    },
    permissionGroups: {
        patients: "المرضى",
        visit: "الزيارة",
        files: "الملفات",
        prescriptionsAndPrintouts: "الروشتة والمطبوعات",
        bookingAndQueue: "الحجز والدور",
        clinic: "العيادة",
    },
};

export default access;
