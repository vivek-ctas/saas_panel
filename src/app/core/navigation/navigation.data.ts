/* eslint-disable */
import { FuseNavigationItem } from '@fuse/components/navigation';

export const defaultNavigation: FuseNavigationItem[] = [
    {
        id: 'dashboard',
        title: 'Dashboard',
        // subtitle: 'Daily updates',
        type: 'basic',
        icon: 'heroicons_solid:home',
        link: '/dashboard'
    },
    {
        id: 'catalog',
        title: 'My Catalog',
        // subtitle: 'Manage Catalog',
        type: 'basic',
        icon: 'heroicons_solid:archive',
        link: '/master/master-catalog'
    },
    {
        id: 'manage-seller-user',
        title: 'Seller User',
        type: 'basic',
        icon: 'heroicons_solid:user',
        link: '/master/seller-user',
    },
    {
        id: 'manage-seller-role',
        title: 'Seller Roles',
        type: 'basic',
        icon: 'heroicons_solid:shield-check',
        link: '/master/seller-role',
    },
    {
        id: 'authorization-workflow',
        title: 'Authorization Workflow',
        // subtitle: 'Amz auto-authorization',
        type: 'basic',
        icon: 'heroicons_solid:user',
        link: '/authorization-workflow'
    },
    {
        id: 'shop',
        title: 'Shop',
        // subtitle: 'Manage Shops',
        type: 'basic',
        icon: 'heroicons_solid:newspaper',
        link: '/master/portal'
    },
    {
        id: 'manage-seller',
        title: 'Seller',
        // subtitle: 'Manage and oversee sellers',
        type: 'basic',
        icon: 'heroicons_solid:user-group',
        link: '/master/seller',
    },
    {
        id: 'manage-user',
        title: 'User',
        // subtitle: 'Manage premises users',
        type: 'basic',
        icon: 'heroicons_solid:users',
        link: '/master/user',
    },
    {
        id: 'manage-role',
        title: 'Roles',
        // subtitle: 'Manage roles',
        type: 'basic',
        icon: 'heroicons_outline:lock-open',
        link: '/master/manage-role',
    },
    {
        id: 'manage-plan',
        title: 'Plans',
        // subtitle: 'Manage plans',
        type: 'basic',
        icon: 'heroicons_outline:lock-open',
        link: '/master/manage-plan',
    },
    {
        id: 'coupon',
        title: 'Coupons',
        // subtitle: 'Manage coupons',
        type: 'basic',
        icon: 'heroicons_outline:ticket',
        link: '/master/coupon',
    },
    // {
    //     id: 'admin-inventory',
    //     title: 'Inventory',
    //     subtitle: 'View seller inventory',
    //     type: 'basic',
    //     icon: 'heroicons_solid:chart-bar',
    //     link: '/master/admin-inventory'
    // },
    {
        id: 'amazon',
        title: 'Amazon',
        icon: 'heroicons_solid:chart-bar',
        type: 'collapsable',
        imageurl: 'assets/amazon-white.jpg',
        children: [
            {
                id: 'amazon.inventory',
                title: 'Inventory',
                icon: 'heroicons_solid:chart-bar',
                type: 'basic',
                link: '/master/amazon-inventory',
            },
            {
                id: 'compliance-setting',
                title: 'Amazon Compliance',
                type: 'basic',
                icon: 'mat_solid:verified',
                link: '/master/amazon/compliance/',
            },
        ]
    },
    {
        id: 'tag-setting',
        title: 'Tag Setting ',
        // subtitle: 'Manage Tags for inventory items',
        type: 'basic',
        icon: 'heroicons_solid:tag',
        link: '/master/tag-setting',
    },
    {
        id: 'general-setting',
        title: 'General Setting',
        // subtitle: 'Manage portal settings',
        type: 'basic',
        icon: 'mat_outline:settings',
        link: '/master/general-setting',
    },
    {
        id: 'system-log',
        title: 'System Log',
        // subtitle: 'View system log',
        type: 'basic',
        icon: 'heroicons_outline:book-open',
        link: '/master/system-logs',
    },
];
