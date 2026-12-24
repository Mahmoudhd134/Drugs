import type en from "../en/printTemplates.ts";

const printTemplates: typeof en = {
    printTemplates: {
        /** الطباعة من صفحة الروشتة */
        print: {
            title: "طباعة الروشتة",
            hint: "اطبع بمقياس 100% دون «ملاءمة للصفحة».",
            gone: "لم يعد لهذه العيادة قالب طباعة.",
        },
        desktopOnly: "افتح هذه الصفحة من جهاز كمبيوتر.",
        empty: "لا يوجد قالب طباعة لهذه العيادة.",
        create: "إنشاء قالب",
        saved: "تم حفظ القالب",
        deleted: "تم حذف القالب",
        deleteConfirm: "حذف قالب الطباعة؟ سيختفي زر «طباعة» من العيادة، ولا يمكن التراجع عن ذلك.",
        unsavedMessage: "لديك تغييرات لم تُحفظ. هل تريد الخروج؟",
        leave: "خروج",
        numberRequired: "أدخل رقمًا.",
        /** الخطوة 4: تصحيح الطابعة */
        calibration: {
            title: "تصحيح الطابعة",
            x: "X: الموجب يمين (مم)",
            y: "Y: الموجب أسفل (مم)",
            helper: "مثال: إذا نزلت الطباعة 2 مم عن مكانها فاكتب Y = −2.",
            cutWarning: "بهذا التصحيح يخرج عنصر أو أكثر عن الورقة وقد يُقص نصه.",
        },
        /** الخطوة 4: الطباعة التجريبية */
        testPrint: {
            button: "طباعة تجريبية",
            hint: "اطبع بمقياس 100% دون «ملاءمة للصفحة».",
        },
        /** الخطوة 4: صورة الورقة */
        paper: {
            title: "صورة الورقة",
            rules: "{{types}}، حتى {{size}}، صورة واحدة لكل عيادة.",
            show: "إظهار الصورة",
            opacity: "شفافية الصورة",
            loadFailed: "تعذر عرض صورة الورقة.",
        },
        kinds: {
            prescriptionText: "نص الروشتة",
            manualInput: "حقل يدوي",
            staticText: "نص ثابت",
            internalData: "بيانات داخلية",
            expression: "تعبير JavaScript",
        },
        functions: {
            fullDate: "التاريخ الكامل",
            time: "الوقت",
            dayOfWeek: "يوم الأسبوع",
            dayOfMonth: "يوم الشهر",
            isoDateTime: "التاريخ والوقت بصيغة ISO",
            pageNumber: "رقم الصفحة",
        },
        panel: {
            label: "إضافة إلى الورقة",
            manual: "يدوي",
            functions: "دوال",
            static: "ثابت",
            later: "لاحقًا",
            internalDataHint: "يأتي بعد إضافة ملفات المرضى.",
            expressionHint: "آخر ما سيُضاف.",
        },
        sheet: {
            label: "معاينة الورقة",
            sampleText: "يظهر نص الروشتة هنا",
        },
        page: {
            title: "الورقة",
            size: "مقاس الورق",
            sizes: {
                A5: "A5",
                A4: "A4",
                custom: "مخصص",
            },
            width: "عرض الورقة (مم)",
            height: "ارتفاع الورقة (مم)",
        },
        config: {
            label: "الإعدادات",
            itemSection: "العنصر",
            sectionError: "فيه خطأ",
            noSelection: "اختر عنصرًا على الورقة لتظهر إعداداته.",
            type: "النوع",
            name: "الاسم",
            functionNameHint: "يظهر في المصمم فقط ولا يُطبع.",
            text: "النص",
            x: "X: من اليسار (مم)",
            y: "Y: من الأعلى (مم)",
            width: "العرض (مم)",
            height: "الارتفاع (مم)",
            fontSize: "حجم الخط (نقطة)",
            align: "المحاذاة",
            alignRight: "يمين",
            alignCenter: "وسط",
            alignLeft: "يسار",
            remove: "حذف العنصر",
        },
        toolbar: {
            undo: "تراجع",
            redo: "إعادة",
            zoomOut: "تصغير",
            zoomIn: "تكبير",
            fit: "ملاءمة",
        },
    },
};

export default printTemplates;
