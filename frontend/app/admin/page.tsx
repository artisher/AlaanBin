
import { AdminMainComponent } from "@/components/AdminMainComponent";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Series } from "@/types/Series";

export default async function AdminDashboard() {
    const cookieStore = await cookies();

    const resMovie = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/admin/movies`,
        {
            cache: "no-store",
            headers: {
                Cookie: cookieStore.toString(),
            },
        }
    );
    // /api/series is paginated (default 20, max 50 per page), so fetch every page
    const allSeries: Series[] = [];
    let seriesPage = 1;
    let seriesTotalPages = 1;

    do {
        const resSeries = await fetch(
            `${process.env.NEXT_PUBLIC_API_URL}/api/series?page=${seriesPage}&limit=50`,
            {
                cache: "no-store",
                headers: {
                    Cookie: cookieStore.toString(),
                },
            }
        );

        if (resSeries.status === 401) {
            redirect("/login");
        }

        if (!resSeries.ok) {
            throw new Error(
                `خطا در دریافت سریال‌ها: ${resSeries.status}`
            );
        }

        const pageData = await resSeries.json();

        if (!pageData || !Array.isArray(pageData.series)) {
            throw new Error("Invalid series response");
        }

        allSeries.push(...pageData.series);
        seriesTotalPages = Number(pageData.totalPages) || 1;
        seriesPage++;
    } while (seriesPage <= seriesTotalPages && seriesPage <= 100);

    const seriesList = { series: allSeries };
    // ادمین لاگین نیست یا توکن معتبر نیست
    if (resMovie.status === 401) {
        redirect("/login");
    }

    if (!resMovie.ok) {
        throw new Error(
            `خطا در دریافت فیلم‌ها: ${resMovie.status}`
        );
    }

    const moviesList = await resMovie.json();

    if (!moviesList || !Array.isArray(moviesList.movies)) {
        throw new Error("Invalid movies response");
    }

    const resRequests = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/admin/requests`,
        {
            cache: "no-store",
            headers: {
                Cookie: cookieStore.toString(),
            },
        }
    );

    if (resRequests.status === 401) {
        redirect("/login");
    }

    if (!resRequests.ok) {
        throw new Error(
            `خطا در دریافت درخواست‌ها: ${resRequests.status}`
        );
    }

    const resStorage = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/admin/storage/movies`,
        {
            cache: "no-store",
            headers: {
                Cookie: cookieStore.toString(),
            },
        }
    );

    if (resStorage.status === 401) {
        redirect("/login");
    }

    if (!resStorage.ok) {
        throw new Error(
            `خطا در دریافت فایل‌های Storage: ${resStorage.status}`
        );
    }

    const storageList = await resStorage.json();


    const requestsList = await resRequests.json();

    if (!requestsList || !Array.isArray(requestsList.requests)) {
        throw new Error("Invalid requests response");
    }

    const resUser = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/admin/users`,
        {
            cache: "no-store",
            headers: {
                Cookie: cookieStore.toString(),
            },
        }
    );

    if (resUser.status === 401) {
        redirect("/login");
    }

    if (!resUser.ok) {
        throw new Error(
            `خطا در دریافت کاربران: ${resUser.status}`
        );
    }

    const userList = await resUser.json();

    if (!Array.isArray(userList)) {
        throw new Error("Invalid users response");
    }

    return (
        <div>
            <AdminMainComponent
                moviesList={moviesList.movies}
                userList={userList}
                requestsList={requestsList.requests}
                seriesList={seriesList.series}
                storageMovies={storageList.movies}
            />
        </div>
    );
}

