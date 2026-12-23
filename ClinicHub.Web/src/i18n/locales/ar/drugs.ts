import type en from "../en/drugs.ts";

const drugs: typeof en = {
    drugs: {
        title: "الأدوية",
        subtitle: "إجمالي الأدوية: {{count, count}}",
        add: "إضافة دواء",
        new: "دواء جديد",
        edit: "تعديل الدواء",
        details: "تفاصيل الدواء",
        searchPlaceholder: "ابحث بالاسم أو المادة الفعالة أو التصنيف…",
        name: "الاسم",
        description: "الوصف",
        actions: "الإجراءات",
        emptyTitle: "لا توجد أدوية بعد",
        emptyDescription: "أضف أول دواء لتبدأ في كتابة الروشتات.",
        noResults: "لا توجد أدوية مطابقة للبحث.",
        created: "تمت إضافة الدواء",
        updated: "تم تحديث الدواء",
        deleted: "تم حذف الدواء",
        deleteTitle: "حذف الدواء؟",
        deleteMessage: "سيتم حذف «\u2068{{name}}\u2069» وإزالته من كل البروتوكولات. لا يمكن التراجع عن ذلك.",
        usedInProtocols: "يُستخدم في هذه البروتوكولات: \u2068{{names}}\u2069",
        // M1.7b: حقول الكتالوج المشترك
        activeIngredients: "المادة الفعالة",
        category: "التصنيف",
        subCategory: "التصنيف الفرعي",
        noSubCategory: "بدون تصنيف فرعي",
        allCategories: "كل التصنيفات",
        allSubCategories: "كل التصنيفات الفرعية",
        categoryPath: "{{category}} › {{subCategory}}",
        categoryLine: "التصنيف: {{path}}",
        chip: {
            own: "خاص بالعيادة",
        },
        view: {
            label: "طريقة العرض",
            tree: "شجرة",
            list: "قائمة",
        },
        source: {
            label: "الأدوية المعروضة",
            all: "الكل",
            shared: "المشتركة",
            own: "أدوية العيادة",
        },
        noOwnDrugs: "لا توجد أدوية خاصة بالعيادة بعد.",
        noFilterResults: "لا توجد أدوية مطابقة للفلاتر.",
        clearFilters: "مسح الفلاتر",
        withdrawn: {
            chip: "معطّل من الإدارة",
            tooltip: "عطّل مدير المنصة هذا الدواء في الكتالوج المشترك، فلا يظهر في البحث. يبقى في البروتوكولات التي تستخدمه.",
            count: "معطّل من الإدارة: {{count, count}}",
        },
    },
    drugTree: {
        label: "كتالوج الأدوية",
        searchPlaceholder: "ابحث بالاسم أو المادة الفعالة أو التصنيف…",
        nodeLabel: "{{name}}، {{count, count}}",
        open: "فتح «⁨{{name}}⁩»",
        close: "إغلاق «⁨{{name}}⁩»",
    },
};

export default drugs;
