export const sampleSubjects = [
    {
        id: "sub-001",
        name: "Mathematics",
        icon: "🔢",
        test_count: 8
    },
    {
        id: "sub-002",
        name: "Physics",
        icon: "⚛️",
        test_count: 6
    },
    {
        id: "sub-003",
        name: "Chemistry",
        icon: "🧪",
        test_count: 7
    },
    {
        id: "sub-004",
        name: "Biology",
        icon: "🧬",
        test_count: 5
    },
    {
        id: "sub-005",
        name: "English",
        icon: "📚",
        test_count: 4
    },
    {
        id: "sub-006",
        name: "Computer Science",
        icon: "💻",
        test_count: 6
    },
    {
        id: "sub-007",
        name: "Economics",
        icon: "💰",
        test_count: 3
    },
    {
        id: "sub-008",
        name: "History",
        icon: "🏛️",
        test_count: 4
    }
];

export const sampleTestPapers = [
    {
        id: "test-001",
        title: "Mathematics Mock Test 2024 - Advanced Level",
        type: "mock",
        subject_id: "sub-001",
        has_view: true,
        has_download: true,
        has_attempt: true,
        pdf_url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
    },
    {
        id: "test-002",
        title: "Physics Practice Paper - Mechanics",
        type: "practice",
        subject_id: "sub-002",
        has_view: true,
        has_download: true,
        has_attempt: true,
        pdf_url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
    },
    {
        id: "test-003",
        title: "Chemistry Previous Year - Organic Chemistry",
        type: "previous",
        subject_id: "sub-003",
        has_view: true,
        has_download: true,
        has_attempt: false,
        pdf_url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
    },
    {
        id: "test-004",
        title: "Biology Sample Test - Cell Biology",
        type: "practice",
        subject_id: "sub-004",
        has_view: true,
        has_download: false,
        has_attempt: true,
        pdf_url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
    },
    {
        id: "test-005",
        title: "English Grammar Test - Advanced",
        type: "practice",
        subject_id: "sub-005",
        has_view: true,
        has_download: true,
        has_attempt: true,
        pdf_url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
    },
    {
        id: "test-006",
        title: "Computer Science Mock - Data Structures",
        type: "mock",
        subject_id: "sub-006",
        has_view: true,
        has_download: true,
        has_attempt: true,
        pdf_url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
    },
    {
        id: "test-007",
        title: "Economics Practice - Microeconomics",
        type: "practice",
        subject_id: "sub-007",
        has_view: true,
        has_download: true,
        has_attempt: false,
        pdf_url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
    },
    {
        id: "test-008",
        title: "History Previous Year - World History",
        type: "previous",
        subject_id: "sub-008",
        has_view: true,
        has_download: true,
        has_attempt: true,
        pdf_url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
    },
    {
        id: "test-009",
        title: "Mathematics Practice - Calculus",
        type: "practice",
        subject_id: "sub-001",
        has_view: true,
        has_download: true,
        has_attempt: true,
        pdf_url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
    },
    {
        id: "test-010",
        title: "Physics Mock Test - Electromagnetism",
        type: "mock",
        subject_id: "sub-002",
        has_view: true,
        has_download: true,
        has_attempt: true,
        pdf_url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
    }
];

export const sampleProgressData = {
    userLevel: {
        level: 8,
        xp: 2450,
        nextLevelXp: 3000,
        progress: 82
    },
    achievements: [
        {
            id: "ach-001",
            name: "First Test",
            description: "Completed your first test",
            icon: "🎯",
            unlocked: true,
            unlockedAt: "2024-01-15"
        },
        {
            id: "ach-002",
            name: "Perfect Score",
            description: "Achieved 100% on any test",
            icon: "🏆",
            unlocked: true,
            unlockedAt: "2024-01-20"
        },
        {
            id: "ach-003",
            name: "Subject Master",
            description: "Completed 5 tests in Mathematics",
            icon: "🔢",
            unlocked: false,
            unlockedAt: null
        },
        {
            id: "ach-004",
            name: "Speed Demon",
            description: "Completed a test in under 30 minutes",
            icon: "⚡",
            unlocked: true,
            unlockedAt: "2024-01-18"
        },
        {
            id: "ach-005",
            name: "Consistent Learner",
            description: "Take tests for 7 consecutive days",
            icon: "📅",
            unlocked: false,
            unlockedAt: null
        }
    ],
    streak: {
        current: 5,
        longest: 12,
        lastTestDate: "2024-01-25"
    },
    recentTests: [
        {
            id: "result-001",
            testTitle: "Mathematics Mock Test 2024",
            score: 85,
            date: "2024-01-25",
            timeSpent: 45,
            questionsCorrect: 17,
            totalQuestions: 20
        },
        {
            id: "result-002",
            testTitle: "Physics Practice - Mechanics",
            score: 92,
            date: "2024-01-23",
            timeSpent: 38,
            questionsCorrect: 23,
            totalQuestions: 25
        },
        {
            id: "result-003",
            testTitle: "Chemistry Previous Year",
            score: 78,
            date: "2024-01-20",
            timeSpent: 52,
            questionsCorrect: 39,
            totalQuestions: 50
        }
    ],
    subjectProgress: [
        {
            subjectId: "sub-001",
            subjectName: "Mathematics",
            testsCompleted: 3,
            averageScore: 82,
            totalTime: 135,
            lastTestDate: "2024-01-25"
        },
        {
            subjectId: "sub-002",
            subjectName: "Physics",
            testsCompleted: 2,
            averageScore: 89,
            totalTime: 78,
            lastTestDate: "2024-01-23"
        },
        {
            subjectId: "sub-003",
            subjectName: "Chemistry",
            testsCompleted: 1,
            averageScore: 78,
            totalTime: 52,
            lastTestDate: "2024-01-20"
        }
    ]
};
