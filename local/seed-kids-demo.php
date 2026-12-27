<?php

use App\Models\Category;
use App\Models\Course;
use App\Models\Enrol;
use App\Models\Lesson;
use App\Models\LessonAssignment;
use App\Models\Question;
use App\Models\Rating;
use App\Models\Section;
use App\Models\User;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;

require getcwd().'/vendor/autoload.php';
$app = require getcwd().'/bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

if (! app()->environment('local') || DB::getDriverName() !== 'sqlite') {
    fwrite(STDERR, "Refusing to run: this needs APP_ENV=local and a SQLite database.\n");
    exit(1);
}

if (Category::where('slug', 'kids')->exists()) {
    echo 'Already seeded. Kids category id: '.Category::where('slug', 'kids')->value('id')."\n";
    exit(0);
}

DB::table('settings')->where('key', 'consultation_sheet_webhook_url')->delete();

DB::transaction(function (): void {
    $kids = Category::factory()->create(['name' => 'اتصالاتي للأطفال', 'slug' => 'kids']);
    $child = Category::factory()->childOf($kids)->create(['name' => 'الروبوتات', 'slug' => 'kids-robots']);
    $other = Category::factory()->create(['name' => 'الشبكات', 'slug' => 'networks']);
    $teacher = User::factory()->instructor()->create(['first_name' => 'سارة', 'last_name' => 'المدرّبة', 'email' => 'teacher@kids.test', 'username' => 'kidsteacher']);
    $student = User::factory()->create(['first_name' => 'ليان', 'last_name' => 'الطالبة', 'email' => 'student@kids.test', 'username' => 'kidsstudent']);

    $base = [
        'user_id' => $teacher->id,
        'language' => 'arabic',
        'level' => 'beginner',
        'outcomes' => ['فهم كيف تنتقل الإشارة', 'بناء أول تجربة اتصال'],
        'requirements' => ['حاسوب أو جهاز لوحي'],
        'faqs' => [['title' => 'ما العمر المناسب؟', 'description' => 'من 8 إلى 14 سنة.']],
    ];

    $free = Course::factory()->create($base + [
        'title' => 'مغامرة الاتصالات الأولى',
        'slug' => 'kids-telecom-adventure',
        'short_description' => 'رحلة ممتعة لاكتشاف عالم الاتصالات.',
        'description' => '<p>يتعلم الأطفال كيف تصل الرسائل بين الأجهزة من خلال تجارب بسيطة.</p>',
        'category_id' => $kids->id,
    ]);
    $paid = Course::factory()->paid(49)->create($base + [
        'title' => 'صانع الروبوت الصغير',
        'slug' => 'kids-little-robot-maker',
        'short_description' => 'خطوات أولى لبناء روبوت يتصل لاسلكيًا.',
        'description' => '<p>دورة عملية للأطفال عن الروبوتات والاتصال اللاسلكي.</p>',
        'category_id' => $child->id,
    ]);
    Course::factory()->paid(25)->create($base + [
        'title' => 'ألعاب الشبكات',
        'slug' => 'kids-network-games',
        'short_description' => 'ألعاب تشرح كيف تعمل الشبكات.',
        'category_id' => $kids->id,
    ]);
    Course::factory()->paid(80)->create($base + ['title' => 'دورة للكبار', 'slug' => 'adult-networks', 'category_id' => $other->id]);

    foreach ([$free, $paid] as $course) {
        $section = Section::factory()->create(['course_id' => $course->id, 'title' => 'الوحدة الأولى']);
        $lesson = ['course_id' => $course->id, 'section_id' => $section->id];
        Lesson::factory()->free()->create($lesson + ['title' => 'كيف تسافر الرسالة؟', 'order' => 1, 'video_url' => 'https://www.youtube.com/watch?v=aqz-KE-bpKQ']);
        $quiz = Lesson::factory()->quiz()->create($lesson + ['title' => 'اختبار قصير', 'order' => 2]);
        Question::factory()->create(['quiz_id' => $quiz->id, 'title' => 'ما الذي ينقل الصوت لاسلكيًا؟', 'options' => ['الموجات', 'الحجارة', 'الماء', 'الورق'], 'correct_answers' => ['الموجات']]);
        $task = Lesson::factory()->assignment()->create($lesson + ['title' => 'واجب الرسم', 'order' => 3]);
        LessonAssignment::factory()->create(['lesson_id' => $task->id, 'instructions' => '<p>ارسم طريق الرسالة من هاتف إلى هاتف.</p>']);
    }

    Lesson::factory()->create(['course_id' => $paid->id, 'section_id' => $paid->sections()->value('id'), 'title' => 'المختبر الصغير', 'order' => 4, 'lesson_type' => 'iframe', 'video_type' => null, 'video_url' => 'https://my-communication.com/labs/little-signal.html', 'duration' => null]);

    Enrol::query()->forceCreate(['user_id' => $student->id, 'course_id' => $paid->id]);
    Rating::query()->create(['rating' => 5, 'title' => 'رائعة', 'review' => 'أحبها ابني كثيرًا.', 'user_id' => $student->id, 'ratable_id' => $free->id, 'ratable_type' => 'course', 'is_approved' => true]);

    echo "Kids category id: {$kids->id}\n";
});
