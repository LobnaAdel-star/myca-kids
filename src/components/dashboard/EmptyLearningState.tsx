import { ChevronLeft } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { CourseCard } from '@/components/course/CourseCard';
import { Button } from '@/components/ui';
import { serverHttp } from '@/lib/api/http.server';
import { getCourses } from '@/lib/api';
import type { CourseSummary } from '@/lib/api';

const CANDIDATE_TAKE = 6;
const RECOMMENDED_COUNT = 3;

async function getRecommendedCourses(): Promise<CourseSummary[]> {
  try {
    const { data } = await getCourses(serverHttp, { limit: CANDIDATE_TAKE });
    if (data.length === 0) return [];

    return [...data]
      .sort((a, b) => b.rating.average - a.rating.average)
      .slice(0, RECOMMENDED_COUNT);
  } catch {
    return [];
  }
}

export async function EmptyLearningState() {
  const recommended = await getRecommendedCourses();

  return (
    <div className="flex flex-col items-center gap-8 py-4 text-center">
      <div className="relative h-[150px] w-[199px] shrink-0">
        <Image
          src="/figma/dashboard/empty-learning-illustration.png"
          alt=""
          fill
          sizes="199px"
          className="object-cover"
          priority={false}
        />
      </div>

      <p className="max-w-md text-2xl leading-8 text-foreground sm:max-w-lg">
        ابدأ رحلتك التعليمية الآن – اختر دورتك الأولى من بين الأفضل تقييمًا
      </p>

      <Button asChild size="md" className="px-8">
        <Link href="/courses">
          استعراض الدورات
          <ChevronLeft className="size-6" aria-hidden />
        </Link>
      </Button>

      {recommended.length > 0 && (
        <div className="flex w-full flex-col items-start gap-6 pt-6 text-start">
          <h3 className="text-2xl font-bold text-section-title">الدورات الاكثر تقييمًا :</h3>
          <div className="grid w-full gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {recommended.map((course) => (
              <CourseCard key={course.id} course={course} className="w-full" />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
