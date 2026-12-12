export interface Movie {
    _id: string;
    slug?: string;
    title: string;
    aliases: string[];
    description: string;
    poster: string;
    heroImage: string;
    videoUrl: string;
    rating: number;
    duration: number;
    topWeek: boolean;
    genre: string[];
    year: number;
    product: string;
}