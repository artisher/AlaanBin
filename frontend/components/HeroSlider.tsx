"use client";

import { useEffect, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectFade, Pagination } from "swiper/modules";
import { Star } from "lucide-react";

import "swiper/css";
import "swiper/css/effect-fade";
import "swiper/css/pagination";

import type { Movie } from "@/types/movies";

interface HeroSliderProps {
    movies: Movie[];
    onMovieClick: (movie: Movie) => void;
}

const MAX_SLIDES = 8;

const HERO_HEIGHT = `
    h-[clamp(620px,78svh,760px)]
    sm:h-[80svh]
    sm:min-h-[620px]
    sm:max-h-[850px]
    lg:h-[clamp(760px,85svh,1800px)]
    lg:max-h-none
`;

function shuffle<T>(arr: T[]): T[] {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

export const HeroSlider = ({ movies, onMovieClick }: HeroSliderProps) => {
    const [slides, setSlides] = useState<Movie[] | null>(null);

    useEffect(() => {
        const withHero = movies.filter((m) => !!m.heroImage);
        setSlides(shuffle(withHero).slice(0, MAX_SLIDES));
    }, [movies]);

    // تا قبل از mount یک placeholder هم‌قد نشان می‌دهیم تا layout نپرد
    if (slides === null) {
        return (
            <section className="relative -mt-16 w-full overflow-hidden">
                <div className={`${HERO_HEIGHT} w-full animate-pulse bg-[#0B0F14]`} />
            </section>
        );
    }

    if (!slides.length) return null;

    return (
        <section className="relative -mt-16 w-full overflow-hidden">
            <Swiper
                modules={[Autoplay, EffectFade, Pagination]}
                effect="fade"
                fadeEffect={{ crossFade: true }}
                autoplay={{
                    delay: 6000,
                    disableOnInteraction: false,
                }}
                pagination={{ clickable: true }}
                loop={slides.length > 1}
                className="hero-swiper"
            >
                {slides.map((movie) => (
                    <SwiperSlide key={movie._id}>
                        <div className={`relative isolate w-full overflow-hidden ${HERO_HEIGHT}`}>
                            {/* Hero Image */}
                            <img
                                src={movie.heroImage}
                                alt={movie.title}
                                className="
                                    absolute inset-0
                                    h-full w-full
                                    object-cover
                                    object-[15%_center]
                                    sm:object-[35%_35%]
                                    md:object-[40%_35%]
                                    lg:object-center
                                "
                            />

                            {/* Main Gradient */}
                            <div
                                className="
                                    pointer-events-none
                                    absolute inset-0
                                    bg-gradient-to-t
                                    from-[#0B0F14]
                                    via-[#0B0F14]/35
                                    to-[#0B0F14]/10
                                "
                            />

                            {/* Side Gradient */}
                            <div
                                className="
                                    pointer-events-none
                                    absolute inset-0
                                    bg-gradient-to-l
                                    from-[#0B0F14]/75
                                    via-transparent
                                    to-transparent
                                "
                            />

                            {/* Extra Mobile Gradient */}
                            <div
                                className="
                                    pointer-events-none
                                    absolute inset-x-0 bottom-0
                                    h-[65%]
                                    bg-gradient-to-t
                                    from-[#0B0F14]
                                    via-[#0B0F14]/75
                                    to-transparent
                                    md:hidden
                                "
                            />

                            {/* Movie Content */}
                            <div
                                className="
                                    absolute z-10
                                    inset-x-4 bottom-32
                                    flex flex-col items-end gap-3
                                    sm:inset-x-8 sm:bottom-36
                                    md:inset-x-auto
                                    md:right-12 md:bottom-44
                                    md:max-w-[48%]
                                    lg:right-16 lg:bottom-44
                                    lg:max-w-[45%]
                                    xl:right-24 xl:max-w-[42%]
                                    2xl:right-32 2xl:max-w-[40%]
                                "
                            >
                                {/* Title */}
                                <h1
                                    className="
                                        w-full text-right
                                        text-3xl font-black
                                        leading-tight tracking-tight
                                        text-white
                                        drop-shadow-[0_4px_18px_rgba(0,0,0,0.9)]
                                        sm:text-4xl
                                        md:text-5xl
                                        lg:text-6xl
                                        2xl:text-7xl
                                        [overflow-wrap:anywhere]
                                    "
                                >
                                    {movie.title}
                                </h1>

                                {/* Metadata */}
                                <div
                                    className="
                                        flex w-full flex-wrap
                                        items-center justify-end
                                        gap-x-3 gap-y-2
                                        text-sm font-medium
                                        text-gray-200
                                        sm:text-base
                                        lg:gap-x-4 lg:text-lg
                                    "
                                >
                                    <span>{movie.year}</span>
                                    <span className="text-white/40">•</span>

                                    <span className="max-w-[160px] truncate sm:max-w-[200px]">
                                        {movie.genre?.slice(0, 2).join("، ")}
                                    </span>

                                    <span className="text-white/40">•</span>

                                    <span className="flex items-center gap-1.5 font-bold text-yellow-400">
                                        <Star size={17} fill="currentColor" />
                                        {movie.rating}
                                    </span>
                                </div>

                                {/* Button */}
                                <button
                                    onClick={() => onMovieClick(movie)}
                                    className="
                                        mt-1 w-full
                                        rounded-xl
                                        bg-[#14C78B]
                                        px-6 py-3
                                        text-sm font-bold text-black
                                        shadow-[0_8px_30px_rgba(20,199,139,0.25)]
                                        transition-all duration-300
                                        hover:-translate-y-1
                                        hover:bg-[#18d995]
                                        active:scale-[0.98]
                                        sm:w-auto sm:px-7 sm:py-3.5
                                        md:px-8 md:py-4 md:text-base
                                    "
                                >
                                    اطلاعات بیشتر
                                </button>
                            </div>
                        </div>
                    </SwiperSlide>
                ))}
            </Swiper>
        </section>
    );
};