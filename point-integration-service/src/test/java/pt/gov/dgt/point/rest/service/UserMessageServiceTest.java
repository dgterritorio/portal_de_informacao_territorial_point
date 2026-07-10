package pt.gov.dgt.point.rest.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Pageable;
import pt.gov.dgt.point.rest.dto.UserMessageDto;
import pt.gov.dgt.point.rest.entity.UserMessage;
import pt.gov.dgt.point.rest.repository.UserMessageRepository;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

/**
 * Unit tests for UserMessageService
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("UserMessageService Tests")
class UserMessageServiceTest {

    @Mock
    private UserMessageRepository userMessageRepository;

    @InjectMocks
    private UserMessageService userMessageService;

    private UserMessage testMessage;
    private final String testUserId = "aaaa-bbbb-cccc-1111";
    private final LocalDateTime now = LocalDateTime.now();

    @BeforeEach
    void setUp() {
        testMessage = UserMessage.builder()
                .id(1L)
                .recipientUserId(testUserId)
                .senderUserId(null)
                .messageType(UserMessage.MessageType.SYSTEM)
                .subject("Test Subject")
                .content("Test Content")
                .isRead(false)
                .createdAt(now)
                .build();
    }

    @Test
    @DisplayName("Should send system message successfully")
    void shouldSendSystemMessageSuccessfully() {
        // Given
        String subject = "Welcome to PoInT";
        String content = "Welcome message content";
        String linkUrl = "https://point.gov.pt/welcome";

        when(userMessageRepository.save(any(UserMessage.class)))
                .thenReturn(testMessage);

        // When
        UserMessageDto result = userMessageService.sendSystemMessage(
                testUserId, subject, content, linkUrl
        );

        // Then
        assertThat(result).isNotNull();
        assertThat(result.getRecipientUserId()).isEqualTo(testUserId);
        assertThat(result.getMessageType()).isEqualTo(UserMessage.MessageType.SYSTEM);
        assertThat(result.getSenderName()).isEqualTo("Sistema PoInT");

        verify(userMessageRepository, times(1)).save(argThat(message ->
                message.getRecipientUserId().equals(testUserId) &&
                message.getSenderUserId() == null &&
                message.getMessageType() == UserMessage.MessageType.SYSTEM
        ));
    }

    @Test
    @DisplayName("Should send admin message successfully")
    void shouldSendAdminMessageSuccessfully() {
        // Given
        String senderUserId = "bbbb-cccc-dddd-2222";
        String subject = "Important Notice";
        String content = "Admin message content";

        UserMessage adminMessage = UserMessage.builder()
                .id(2L)
                .recipientUserId(testUserId)
                .senderUserId(senderUserId)
                .messageType(UserMessage.MessageType.ADMIN)
                .subject(subject)
                .content(content)
                .isRead(false)
                .createdAt(now)
                .build();

        when(userMessageRepository.save(any(UserMessage.class)))
                .thenReturn(adminMessage);

        // When
        UserMessageDto result = userMessageService.sendAdminMessage(
                testUserId, senderUserId, subject, content
        );

        // Then
        assertThat(result).isNotNull();
        assertThat(result.getRecipientUserId()).isEqualTo(testUserId);
        assertThat(result.getSenderUserId()).isEqualTo(senderUserId);
        assertThat(result.getMessageType()).isEqualTo(UserMessage.MessageType.ADMIN);

        verify(userMessageRepository, times(1)).save(argThat(message ->
                message.getMessageType() == UserMessage.MessageType.ADMIN &&
                message.getSenderUserId().equals(senderUserId)
        ));
    }

    @Test
    @DisplayName("Should get user messages successfully")
    void shouldGetUserMessagesSuccessfully() {
        // Given
        int limit = 10;
        List<UserMessage> messages = Arrays.asList(testMessage);

        when(userMessageRepository.findByRecipientUserIdOrderByCreatedAtDesc(
                eq(testUserId), any(Pageable.class)
        )).thenReturn(messages);

        // When
        List<UserMessageDto> result = userMessageService.getUserMessages(testUserId, limit);

        // Then
        assertThat(result).isNotNull();
        assertThat(result).hasSize(1);
        assertThat(result.get(0).getRecipientUserId()).isEqualTo(testUserId);

        verify(userMessageRepository, times(1))
                .findByRecipientUserIdOrderByCreatedAtDesc(eq(testUserId), any(Pageable.class));
    }

    @Test
    @DisplayName("Should get unread messages successfully")
    void shouldGetUnreadMessagesSuccessfully() {
        // Given
        int limit = 5;
        List<UserMessage> unreadMessages = Arrays.asList(testMessage);

        when(userMessageRepository.findByRecipientUserIdAndIsReadOrderByCreatedAtDesc(
                eq(testUserId), eq(false), any(Pageable.class)
        )).thenReturn(unreadMessages);

        // When
        List<UserMessageDto> result = userMessageService.getUnreadMessages(testUserId, limit);

        // Then
        assertThat(result).isNotNull();
        assertThat(result).hasSize(1);
        assertThat(result.get(0).getIsRead()).isFalse();

        verify(userMessageRepository, times(1))
                .findByRecipientUserIdAndIsReadOrderByCreatedAtDesc(
                        eq(testUserId), eq(false), any(Pageable.class)
                );
    }

    @Test
    @DisplayName("Should get unread count successfully")
    void shouldGetUnreadCountSuccessfully() {
        // Given
        long expectedCount = 3L;

        when(userMessageRepository.countByRecipientUserIdAndIsRead(testUserId, false))
                .thenReturn(expectedCount);

        // When
        long result = userMessageService.getUnreadCount(testUserId);

        // Then
        assertThat(result).isEqualTo(expectedCount);

        verify(userMessageRepository, times(1))
                .countByRecipientUserIdAndIsRead(testUserId, false);
    }

    @Test
    @DisplayName("Should mark message as read successfully")
    void shouldMarkMessageAsReadSuccessfully() {
        // Given
        Long messageId = 1L;

        when(userMessageRepository.markAsRead(messageId, testUserId))
                .thenReturn(1);

        // When
        boolean result = userMessageService.markAsRead(messageId, testUserId);

        // Then
        assertThat(result).isTrue();

        verify(userMessageRepository, times(1)).markAsRead(messageId, testUserId);
    }

    @Test
    @DisplayName("Should return false when marking non-existent message as read")
    void shouldReturnFalseWhenMarkingNonExistentMessageAsRead() {
        // Given
        Long messageId = 999L;

        when(userMessageRepository.markAsRead(messageId, testUserId))
                .thenReturn(0);

        // When
        boolean result = userMessageService.markAsRead(messageId, testUserId);

        // Then
        assertThat(result).isFalse();
    }

    @Test
    @DisplayName("Should mark all messages as read successfully")
    void shouldMarkAllMessagesAsReadSuccessfully() {
        // Given
        int expectedCount = 5;

        when(userMessageRepository.markAllAsRead(testUserId))
                .thenReturn(expectedCount);

        // When
        int result = userMessageService.markAllAsRead(testUserId);

        // Then
        assertThat(result).isEqualTo(expectedCount);

        verify(userMessageRepository, times(1)).markAllAsRead(testUserId);
    }

    @Test
    @DisplayName("Should return empty list when user has no messages")
    void shouldReturnEmptyListWhenUserHasNoMessages() {
        // Given
        int limit = 10;

        when(userMessageRepository.findByRecipientUserIdOrderByCreatedAtDesc(
                eq(testUserId), any(Pageable.class)
        )).thenReturn(List.of());

        // When
        List<UserMessageDto> result = userMessageService.getUserMessages(testUserId, limit);

        // Then
        assertThat(result).isNotNull();
        assertThat(result).isEmpty();
    }

    @Test
    @DisplayName("Should set correct sender name for system messages")
    void shouldSetCorrectSenderNameForSystemMessages() {
        // Given
        when(userMessageRepository.save(any(UserMessage.class)))
                .thenReturn(testMessage);

        // When
        UserMessageDto result = userMessageService.sendSystemMessage(
                testUserId, "Subject", "Content", null
        );

        // Then
        assertThat(result.getSenderName()).isEqualTo("Sistema PoInT");
    }

    @Test
    @DisplayName("Should set correct sender name for admin messages")
    void shouldSetCorrectSenderNameForAdminMessages() {
        // Given
        String adminUserId = "cccc-dddd-eeee-3333";
        UserMessage adminMessage = UserMessage.builder()
                .id(2L)
                .recipientUserId(testUserId)
                .senderUserId(adminUserId)
                .messageType(UserMessage.MessageType.ADMIN)
                .subject("Test")
                .content("Test")
                .isRead(false)
                .createdAt(now)
                .build();

        when(userMessageRepository.save(any(UserMessage.class)))
                .thenReturn(adminMessage);

        // When
        UserMessageDto result = userMessageService.sendAdminMessage(
                testUserId, adminUserId, "Subject", "Content"
        );

        // Then
        // senderName for ADMIN (backoffice) messages is always the generic brand name
        assertThat(result.getSenderName()).isEqualTo("Administrador PoInT");
    }

    @Test
    @DisplayName("Should delete all messages for user successfully")
    void shouldDeleteAllMessagesForUserSuccessfully() {
        // Given
        int expectedCount = 5;

        when(userMessageRepository.softDeleteAllByRecipientUserId(testUserId))
                .thenReturn(expectedCount);

        // When
        int result = userMessageService.deleteAllMessagesForUser(testUserId);

        // Then
        assertThat(result).isEqualTo(expectedCount);
        verify(userMessageRepository, times(1)).softDeleteAllByRecipientUserId(testUserId);
    }

    @Test
    @DisplayName("Should return zero when deleting all messages and user has no messages")
    void shouldReturnZeroWhenDeletingAllMessagesWithNoMessages() {
        // Given
        when(userMessageRepository.softDeleteAllByRecipientUserId(testUserId))
                .thenReturn(0);

        // When
        int result = userMessageService.deleteAllMessagesForUser(testUserId);

        // Then
        assertThat(result).isZero();
        verify(userMessageRepository, times(1)).softDeleteAllByRecipientUserId(testUserId);
    }

    @Test
    @DisplayName("Should delete selected messages for user successfully")
    void shouldDeleteSelectedMessagesForUserSuccessfully() {
        // Given
        List<Long> messageIds = Arrays.asList(1L, 2L, 3L);
        int expectedCount = 3;

        when(userMessageRepository.softDeleteByIdsAndRecipientUserId(messageIds, testUserId))
                .thenReturn(expectedCount);

        // When
        int result = userMessageService.deleteSelectedMessagesForUser(messageIds, testUserId);

        // Then
        assertThat(result).isEqualTo(expectedCount);
        verify(userMessageRepository, times(1)).softDeleteByIdsAndRecipientUserId(messageIds, testUserId);
    }

    @Test
    @DisplayName("Should return zero when deleting selected messages with empty list")
    void shouldReturnZeroWhenDeletingSelectedMessagesWithEmptyList() {
        // Given
        List<Long> emptyIds = List.of();

        // When
        int result = userMessageService.deleteSelectedMessagesForUser(emptyIds, testUserId);

        // Then
        assertThat(result).isZero();
        verify(userMessageRepository, never()).softDeleteByIdsAndRecipientUserId(any(), anyString());
    }

    @Test
    @DisplayName("Should return zero when deleting selected messages with null list")
    void shouldReturnZeroWhenDeletingSelectedMessagesWithNullList() {
        // When
        int result = userMessageService.deleteSelectedMessagesForUser(null, testUserId);

        // Then
        assertThat(result).isZero();
        verify(userMessageRepository, never()).softDeleteByIdsAndRecipientUserId(any(), anyString());
    }

    @Test
    @DisplayName("Should handle partial ownership when deleting selected messages")
    void shouldHandlePartialOwnershipWhenDeletingSelectedMessages() {
        // Given
        List<Long> messageIds = Arrays.asList(1L, 2L, 3L);
        int expectedCount = 2; // Only 2 out of 3 belong to the user

        when(userMessageRepository.softDeleteByIdsAndRecipientUserId(messageIds, testUserId))
                .thenReturn(expectedCount);

        // When
        int result = userMessageService.deleteSelectedMessagesForUser(messageIds, testUserId);

        // Then
        assertThat(result).isEqualTo(expectedCount);
        verify(userMessageRepository, times(1)).softDeleteByIdsAndRecipientUserId(messageIds, testUserId);
    }
}

