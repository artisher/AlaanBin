'use client';

import React, { useState, useEffect } from 'react';
import type { User } from "@/types/user";
import toast from 'react-hot-toast';
// ۱. اینترفیس‌ها (همون‌هایی که داشتی)


interface EditUserModalProps {
    isOpen: boolean;
    user: User | null;
    onClose: () => void;
    onSave: (updatedUser: User) => void;
}

// ۲. تابع ارسال به سرور (همون‌هایی که داشتی، فقط کمی تمیزتر)
const updateUserOnServer = async (userId: string, userData: User) => {
    try {
        const payload: Partial<User> = {
            fullName: userData.fullName,
            phoneNumber: userData.phoneNumber,
            email: userData.email,
            country: userData.country,
            city: userData.city,
            role: userData.role,
            hasActiveSubscription: userData.hasActiveSubscription,
            subscriptionExpireDate: userData.subscriptionExpireDate,
            favoriteTitle: userData.favoriteTitle,
        };

        // فقط اگر پسورد جدید وارد شده باشد
        if (userData.password?.trim()) {
            payload.password = userData.password;
        }

        const response = await fetch(
            `${process.env.NEXT_PUBLIC_API_URL}/api/admin/users/${userId}`,
            {
                method: "PUT",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(payload),
            }
        );

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || "خطا در بروزرسانی اطلاعات");
        }

        return await response.json();
    } catch (error) {
        console.error("Error updating user:", error);
        throw error;
    }
};

// Read-only: never sent back to the server. Times are in the admin's own time zone.
const formatSignUp = (value?: string | Date | null) => {
    const date = value ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime())) return null;

    // Browsers order the parts differently, so put them together here: شنبه ۲۸ آذر ۱۴۰۵
    const parts = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
        weekday: "long", year: "numeric", month: "long", day: "numeric",
    }).formatToParts(date);
    const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";

    return {
        persian: `${part("weekday")} ${part("day")} ${part("month")} ${part("year")}`,
        gregorian: date.toLocaleDateString("en-GB", {
            year: "numeric", month: "short", day: "numeric",
        }),
        time: date.toLocaleTimeString("fa-IR", {
            hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
        }),
    };
};

const EditUserModal: React.FC<EditUserModalProps> = ({ isOpen, user, onClose, onSave }) => {

    const [editedUser, setEditedUser] = useState<User | null>(user);


    useEffect(() => {
        if (user) {
            setEditedUser(user);
        }
    }, [user]);


    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;

        setEditedUser((prev) => {
            if (!prev) return prev;

            if (name === 'hasActiveSubscription') {

                return { ...prev, [name]: value === 'true' };
            }


            return { ...prev, [name]: value };
        });


    };

    const handleSave = async () => {
        if (!editedUser) {
            toast.error("Couldn't find the user.");

            return;
        }

        try {
            // فراخوانی تابع ارسال به سرور
            const updatedData = await updateUserOnServer(editedUser._id, editedUser);



            onSave(updatedData);

            // بستن مودال
            onClose();

        } catch (error: any) {
            toast.error("An error occurred. Check the console .");

            console.error(error);
        }
    };


    if (!isOpen || !editedUser) return null;

    const signUp = formatSignUp(editedUser.signUpDate);

    return (
        <div
            className="fixed inset-0 bg-black/60 flex justify-center items-center z-50"
            onClick={onClose}
        >
            <div
                className="bg-gray-800 p-8 rounded-lg w-[90%] max-w-3xl relative shadow-2xl max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
            >
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-gray-400 hover:text-white text-2xl"
                >
                    ×
                </button>

                <h2 className="text-xl font-bold mb-6 text-white">
                    ویرایش کاربر: {editedUser.fullName}
                </h2>

                <div className="mb-6 rounded-md border border-gray-600 bg-gray-900/40 p-3 text-sm text-gray-300">
                    <span className="block font-medium mb-1">زمان ثبت‌نام</span>
                    {signUp ? (
                        <>
                            <span className="block text-white text-base">
                                {signUp.persian}، ساعت {signUp.time}
                            </span>
                            <span className="block text-xs text-gray-400 mt-1">
                                <bdi dir="ltr">{signUp.gregorian}</bdi> (به ساعت دستگاه شما)
                            </span>
                        </>
                    ) : (
                        <span className="text-gray-400">ثبت نشده</span>
                    )}
                </div>

                <div className="space-y-5 flex flex-wrap gap-6 justify-center">
                    {/* نام کامل */}
                    <div className='w-full sm:w-75'>
                        <label htmlFor="fullName" className="block text-sm font-medium text-gray-300 mb-1">نام کامل</label>
                        <input
                            type="text"
                            id="fullName"
                            name="fullName"
                            value={editedUser.fullName}
                            onChange={handleChange}
                            className="w-full rounded-md border border-gray-600 bg-gray-700 text-white shadow-sm focus:border-[#14c78b] focus:ring-[#14c78b] sm:text-sm p-2"
                        />
                    </div>

                    {/* ایمیل */}
                    <div className='w-full sm:w-75'>
                        <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-1">ایمیل</label>
                        <input
                            type="email"
                            id="email"
                            name="email"
                            value={editedUser.email}
                            onChange={handleChange}
                            className="w-full rounded-md border border-gray-600 bg-gray-700 text-white shadow-sm focus:border-[#14c78b] focus:ring-[#14c78b] sm:text-sm p-2"
                        />
                    </div>

                    {/* شماره تلفن */}
                    <div className='w-full sm:w-75'>
                        <label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-300 mb-1">شماره تلفن</label>
                        <input
                            type="text"
                            id="phoneNumber"
                            name="phoneNumber"
                            value={editedUser.phoneNumber}
                            onChange={handleChange}
                            className="w-full rounded-md border border-gray-600 bg-gray-700 text-white shadow-sm focus:border-[#14c78b] focus:ring-[#14c78b] sm:text-sm p-2"
                        />
                    </div>
                    <div className='w-full sm:w-75'>
                        <label htmlFor="password" className="block text-sm font-medium text-gray-300 mb-1">پسورد </label>
                        <input
                            type="text"
                            id="password"
                            name="password"

                            onChange={handleChange}
                            className="w-full rounded-md border border-gray-600 bg-gray-700 text-white shadow-sm focus:border-[#14c78b] focus:ring-[#14c78b] sm:text-sm p-2"
                        />
                    </div>
                    {/* کشور */}
                    <div className='w-full sm:w-75'>
                        <label htmlFor="country" className="block text-sm font-medium text-gray-300 mb-1">کشور</label>
                        <input
                            type="text"
                            id="country"
                            name="country"
                            value={editedUser.country}
                            onChange={handleChange}
                            className="w-full rounded-md border border-gray-600 bg-gray-700 text-white shadow-sm focus:border-[#14c78b] focus:ring-[#14c78b] sm:text-sm p-2"
                        />
                    </div>

                    {/* شهر */}
                    <div className='w-full sm:w-75'>
                        <label htmlFor="city" className="block text-sm font-medium text-gray-300 mb-1">شهر</label>
                        <input
                            type="text"
                            id="city"
                            name="city"
                            value={editedUser.city}
                            onChange={handleChange}
                            className="w-full rounded-md border border-gray-600 bg-gray-700 text-white shadow-sm focus:border-[#14c78b] focus:ring-[#14c78b] sm:text-sm p-2"
                        />
                    </div>

                    {/* نقش */}
                    <div className='w-full sm:w-75'>
                        <label htmlFor="role" className="block text-sm font-medium text-gray-300 mb-1">نقش</label>
                        <select
                            id="role"
                            name="role"
                            value={editedUser.role}
                            onChange={handleChange}
                            className="w-full rounded-md border border-gray-600 bg-gray-700 text-white shadow-sm focus:border-[#14c78b] focus:ring-[#14c78b] sm:text-sm p-2"
                        >
                            <option value="user">کاربر</option>
                            <option value="admin">ادمین</option>
                        </select>
                    </div>

                    {/* اشتراک فعال */}
                    <div className='w-full sm:w-75'>
                        <label htmlFor="hasActiveSubscription" className="block text-sm font-medium text-gray-300 mb-1">اشتراک فعال</label>
                        <select
                            id="hasActiveSubscription"
                            name="hasActiveSubscription"
                            value={editedUser.hasActiveSubscription ? "true" : "false"}
                            onChange={handleChange}
                            className="w-full rounded-md border border-gray-600 bg-gray-700 text-white shadow-sm focus:border-[#14c78b] focus:ring-[#14c78b] sm:text-sm p-2"
                        >
                            <option value="true">دارد</option>
                            <option value="false">ندارد</option>
                        </select>
                    </div>

                    {/* تاریخ انقضا */}
                    <div className='w-full sm:w-75'>
                        <label htmlFor="subscriptionExpireDate" className="block text-sm font-medium text-gray-300 mb-1">تاریخ تمام شدن عضویت</label>
                        <input
                            type="date"
                            id="subscriptionExpireDate"
                            name="subscriptionExpireDate"
                            value={
                                editedUser.subscriptionExpireDate
                                    ? new Date(editedUser.subscriptionExpireDate)
                                        .toISOString()
                                        .split("T")[0]
                                    : ""
                            }
                            onChange={handleChange}
                            className="w-full rounded-md border border-gray-600 bg-gray-700 text-white shadow-sm focus:border-[#14c78b] focus:ring-[#14c78b] sm:text-sm p-2"
                        />
                    </div>
                </div>

                <div className="mt-8 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 border border-gray-600 rounded-md text-sm font-medium text-gray-300 hover:bg-gray-700 hover:text-white"
                    >
                        لغو
                    </button>
                    <button
                        onClick={handleSave}
                        className="px-4 py-2 bg-[#14c78b] rounded-md text-sm font-medium text-white hover:bg-[#12b07a] focus:outline-none focus:ring-2 focus:ring-[#14c78b] focus:ring-offset-2 focus:ring-offset-gray-800"
                    >
                        ذخیره تغییرات
                    </button>
                </div>
            </div>
        </div>
    );
};

export default EditUserModal;
