import type en from "../en/access.ts";

const access: typeof en = {
    access: {
        noPermissionTitle: "لا توجد صلاحية",
        noPermissionDescription: "ليست لديك صلاحية لفتح هذه الصفحة. اطلبها من مالك العيادة إن احتجت إليها.",
        noPermissionTooltip: "ليست لديك صلاحية",
        goHome: "الذهاب إلى صفحة البداية",
        nothingToPick: "ليست لديك صلاحية للبحث في الأدوية أو البروتوكولات.",
    },
    permissionModules: {
        catalog: "الأدوية والبروتوكولات",
        prescription: "الروشتة",
    },
    permissionResources: {
        drugs: "الأدوية",
        protocols: "البروتوكولات",
        prescriptions: "الروشتة",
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
        },
    },
};

export default access;
