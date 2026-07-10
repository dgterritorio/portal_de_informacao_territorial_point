package pt.gov.dgt.point.rest.repository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;
import pt.gov.dgt.point.rest.entity.UserMessage;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Repository tests for UserMessageRepository.
 * Uses H2 in-memory database with @DataJpaTest.
 */
@DataJpaTest
@ActiveProfiles("test")
class UserMessageRepositoryTest {

    @Autowired
    private UserMessageRepository userMessageRepository;

    private UserMessage msg1;
    private UserMessage msg2;
    private UserMessage msg3;
    private UserMessage msg4;

    @BeforeEach
    void setUp() {
        userMessageRepository.deleteAll();

        msg1 = UserMessage.builder()
                .recipientUserId("user-1")
                .senderUserId("admin-1")
                .messageType(UserMessage.MessageType.ADMIN)
                .subject("Welcome to POiNT")
                .content("Welcome to the POiNT platform!")
                .isRead(false)
                .build();

        msg2 = UserMessage.builder()
                .recipientUserId("user-1")
                .senderUserId("system")
                .messageType(UserMessage.MessageType.SYSTEM)
                .subject("System Update")
                .content("A new feature has been added.")
                .isRead(true)
                .build();

        msg3 = UserMessage.builder()
                .recipientUserId("user-2")
                .senderUserId("admin-1")
                .messageType(UserMessage.MessageType.ADMIN)
                .subject("Important Notice")
                .content("Please review the new policy.")
                .isRead(false)
                .build();

        msg4 = UserMessage.builder()
                .recipientUserId("user-1")
                .messageType(UserMessage.MessageType.SYSTEM)
                .subject("Maintenance Scheduled")
                .content("System maintenance is scheduled for this weekend.")
                .isRead(false)
                .build();

        userMessageRepository.saveAll(List.of(msg1, msg2, msg3, msg4));
    }

    @Nested
    @DisplayName("Basic CRUD Operations")
    class BasicCrudTests {

        @Test
        @DisplayName("Should save and retrieve message by ID")
        void shouldSaveAndRetrieveById() {
            UserMessage found = userMessageRepository.findById(msg1.getId()).orElseThrow();
            assertThat(found.getSubject()).isEqualTo("Welcome to POiNT");
            assertThat(found.getRecipientUserId()).isEqualTo("user-1");
            assertThat(found.getMessageType()).isEqualTo(UserMessage.MessageType.ADMIN);
        }

        @Test
        @DisplayName("Should persist all message fields correctly")
        void shouldPersistAllFields() {
            UserMessage found = userMessageRepository.findById(msg1.getId()).orElseThrow();
            assertThat(found.getSenderUserId()).isEqualTo("admin-1");
            assertThat(found.getContent()).isEqualTo("Welcome to the POiNT platform!");
            assertThat(found.getIsRead()).isFalse();
        }

        @Test
        @DisplayName("Should delete message by ID and recipient")
        void shouldDeleteByIdAndRecipientUserId() {
            userMessageRepository.deleteByIdAndRecipientUserId(msg1.getId(), "user-1");
            assertThat(userMessageRepository.findById(msg1.getId())).isEmpty();
        }
    }

    @Nested
    @DisplayName("Find By Recipient")
    class FindByRecipientTests {

        @Test
        @DisplayName("Should find messages by recipient ordered by creation date desc")
        void shouldFindByRecipientOrderedByDate() {
            List<UserMessage> messages = userMessageRepository.findByRecipientUserIdOrderByCreatedAtDesc("user-1", PageRequest.of(0, 10));
            assertThat(messages).hasSize(3);
            // Verify ordering - most recent first
            for (int i = 0; i < messages.size() - 1; i++) {
                assertThat(messages.get(i).getCreatedAt()).isAfterOrEqualTo(messages.get(i + 1).getCreatedAt());
            }
        }

        @Test
        @DisplayName("Should find messages for different recipient")
        void shouldFindMessagesForDifferentRecipient() {
            List<UserMessage> messages = userMessageRepository.findByRecipientUserIdOrderByCreatedAtDesc("user-2", PageRequest.of(0, 10));
            assertThat(messages).hasSize(1);
            assertThat(messages.get(0).getSubject()).isEqualTo("Important Notice");
        }

        @Test
        @DisplayName("Should return empty for non-existent recipient")
        void shouldReturnEmptyForNonExistentRecipient() {
            List<UserMessage> messages = userMessageRepository.findByRecipientUserIdOrderByCreatedAtDesc("nonexistent", PageRequest.of(0, 10));
            assertThat(messages).isEmpty();
        }
    }

    @Nested
    @DisplayName("Find Unread Messages")
    class FindUnreadTests {

        @Test
        @DisplayName("Should find unread messages for recipient")
        void shouldFindUnreadMessages() {
            List<UserMessage> unread = userMessageRepository.findByRecipientUserIdAndIsReadOrderByCreatedAtDesc("user-1", false, PageRequest.of(0, 10));
            assertThat(unread).hasSize(2); // msg1 and msg4 are unread
            assertThat(unread).allMatch(m -> !m.getIsRead());
        }

        @Test
        @DisplayName("Should find read messages for recipient")
        void shouldFindReadMessages() {
            List<UserMessage> read = userMessageRepository.findByRecipientUserIdAndIsReadOrderByCreatedAtDesc("user-1", true, PageRequest.of(0, 10));
            assertThat(read).hasSize(1); // msg2 is read
            assertThat(read.get(0).getSubject()).isEqualTo("System Update");
        }

        @Test
        @DisplayName("Should count unread messages for recipient")
        void shouldCountUnreadMessages() {
            long count = userMessageRepository.countByRecipientUserIdAndIsRead("user-1", false);
            assertThat(count).isEqualTo(2);
        }

        @Test
        @DisplayName("Should count total messages for recipient")
        void shouldCountTotalMessages() {
            long count = userMessageRepository.countByRecipientUserId("user-1");
            assertThat(count).isEqualTo(3);
        }
    }

    @Nested
    @DisplayName("Mark As Read")
    class MarkAsReadTests {

        @Test
        @DisplayName("Should mark a single message as read")
        void shouldMarkSingleMessageAsRead() {
            int updated = userMessageRepository.markAsRead(msg1.getId(), "user-1");
            assertThat(updated).isEqualTo(1);

            UserMessage found = userMessageRepository.findById(msg1.getId()).orElseThrow();
            assertThat(found.getIsRead()).isTrue();
            assertThat(found.getReadAt()).isNotNull();
        }

        @Test
        @DisplayName("Should not mark message as read for different recipient")
        void shouldNotMarkAsReadForDifferentRecipient() {
            int updated = userMessageRepository.markAsRead(msg1.getId(), "user-2");
            assertThat(updated).isEqualTo(0);

            UserMessage found = userMessageRepository.findById(msg1.getId()).orElseThrow();
            assertThat(found.getIsRead()).isFalse();
        }

        @Test
        @DisplayName("Should mark all messages as read for a recipient")
        void shouldMarkAllAsRead() {
            int updated = userMessageRepository.markAllAsRead("user-1");
            assertThat(updated).isEqualTo(2); // msg1 and msg4 were unread

            long unreadCount = userMessageRepository.countByRecipientUserIdAndIsRead("user-1", false);
            assertThat(unreadCount).isZero();
        }
    }

    @Nested
    @DisplayName("Soft Delete")
    class SoftDeleteTests {

        @Test
        @DisplayName("Should soft-delete a message for recipient")
        void shouldSoftDeleteMessage() {
            int deleted = userMessageRepository.softDeleteByIdAndRecipientUserId(msg1.getId(), "user-1");
            assertThat(deleted).isEqualTo(1);

            UserMessage found = userMessageRepository.findById(msg1.getId()).orElseThrow();
            assertThat(found.getRecipientDeletedAt()).isNotNull();
        }

        @Test
        @DisplayName("Should not soft-delete message for different recipient")
        void shouldNotSoftDeleteForDifferentRecipient() {
            int deleted = userMessageRepository.softDeleteByIdAndRecipientUserId(msg1.getId(), "user-2");
            assertThat(deleted).isEqualTo(0);
        }

        @Test
        @DisplayName("Should soft-delete all messages for a recipient")
        void shouldSoftDeleteAllMessages() {
            int deleted = userMessageRepository.softDeleteAllByRecipientUserId("user-1");
            assertThat(deleted).isEqualTo(3); // all 3 messages for user-1
        }

        @Test
        @DisplayName("Should soft-delete multiple messages by IDs")
        void shouldSoftDeleteMultipleByIds() {
            int deleted = userMessageRepository.softDeleteByIdsAndRecipientUserId(
                    List.of(msg1.getId(), msg4.getId()), "user-1");
            assertThat(deleted).isEqualTo(2);
        }

        @Test
        @DisplayName("Should exclude soft-deleted messages from queries")
        void shouldExcludeSoftDeletedFromQueries() {
            // Soft-delete msg1
            userMessageRepository.softDeleteByIdAndRecipientUserId(msg1.getId(), "user-1");

            // Query should exclude soft-deleted
            List<UserMessage> messages = userMessageRepository.findByRecipientUserIdOrderByCreatedAtDesc("user-1", PageRequest.of(0, 10));
            assertThat(messages).hasSize(2); // msg2 and msg4 remain visible
        }

        @Test
        @DisplayName("Should exclude soft-deleted from unread count")
        void shouldExcludeSoftDeletedFromUnreadCount() {
            // Soft-delete msg1 (unread)
            userMessageRepository.softDeleteByIdAndRecipientUserId(msg1.getId(), "user-1");

            long unreadCount = userMessageRepository.countByRecipientUserIdAndIsRead("user-1", false);
            assertThat(unreadCount).isEqualTo(1); // only msg4 remains unread and visible
        }
    }

    @Nested
    @DisplayName("Sender Queries")
    class SenderTests {

        @Test
        @DisplayName("Should find messages by sender")
        void shouldFindBySender() {
            List<UserMessage> messages = userMessageRepository.findBySenderUserIdOrderByCreatedAtDesc("admin-1", PageRequest.of(0, 10));
            assertThat(messages).hasSize(2); // msg1 and msg3
        }

        @Test
        @DisplayName("Should find distinct recipient user IDs")
        void shouldFindDistinctRecipientUserIds() {
            List<String> recipientIds = userMessageRepository.findDistinctRecipientUserIds();
            assertThat(recipientIds).containsExactlyInAnyOrder("user-1", "user-2");
        }

        @Test
        @DisplayName("Should count distinct recipient user IDs")
        void shouldCountDistinctRecipientUserIds() {
            long count = userMessageRepository.countDistinctRecipientUserIds();
            assertThat(count).isEqualTo(2);
        }
    }

    @Nested
    @DisplayName("Message Type Statistics")
    class StatisticsTests {

        @Test
        @DisplayName("Should count messages by read status")
        void shouldCountByReadStatus() {
            assertThat(userMessageRepository.countByIsRead(false)).isEqualTo(3); // msg1, msg3, msg4
            assertThat(userMessageRepository.countByIsRead(true)).isEqualTo(1); // msg2
        }

        @Test
        @DisplayName("Should count messages by type")
        void shouldCountByType() {
            assertThat(userMessageRepository.countByMessageType(UserMessage.MessageType.SYSTEM)).isEqualTo(2); // msg2, msg4
            assertThat(userMessageRepository.countByMessageType(UserMessage.MessageType.ADMIN)).isEqualTo(2); // msg1, msg3
        }
    }
}