
'use server';

import { db } from '@/lib/firebase-admin'; // Use admin SDK for backend operations

export type Order = {
    id: string;
    userId: string;
    fullName: string;
    address1: string;
    address2?: string;
    city: string;
    state: string;
    zip: string;
    country: string;
    status: 'processing' | 'shipped' | 'delivered' | 'cancelled';
    createdAt: string; // ISO String
};

// This function is intended for admin use only.
export async function getAllOrders(): Promise<Order[]> {
    const ordersRef = db.collection('orders');
    const q = ordersRef.orderBy('createdAt', 'desc');
    
    const querySnapshot = await q.get();
    
    const orders = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            createdAt: data.createdAt.toDate().toISOString(),
        } as Order;
    });
    
    return orders;
}
